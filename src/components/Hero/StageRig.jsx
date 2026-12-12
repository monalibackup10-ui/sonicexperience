import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useBassSimulation } from '../../hooks/useBassSimulation.js'
import { brandConfig } from '../../config/brandConfig.js'
import { sceneConfig } from '../../config/sceneConfig.js'

/**
 * Stage rig: an overhead box truss (with towers on wide screens), moving-head
 * "disco" fixtures hanging from it and a few floor-standing heads behind the
 * subwoofer. Beams are additive haze cones; overhead beams paint soft spots
 * on the floor. A light show follows the song sections of the bass engine:
 *   groove    → slow alternating sweeps in brand blues
 *   build     → beams converge and speed up, then black out before the drop
 *   drop      → fast mirrored fans, colour change every bar, white strobes
 *   breakdown → slow, dim, deep blue
 * Fixtures power on one by one at the end of the opening.
 */

const BEAM_LENGTH = 15
const BEAM_RADIUS = 1.05

const beamVert = /* glsl */ `
  varying vec2 vUv; varying float vFacing; varying vec3 vWorld;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vec3 n = normalize(normalMatrix * normal);
    vec4 mv = viewMatrix * world;
    vFacing = abs(dot(n, normalize(-mv.xyz)));
    gl_Position = projectionMatrix * mv;
  }
`
const beamFrag = /* glsl */ `
  uniform vec3 uColor; uniform float uOpacity; uniform float uFloor; uniform float uTime;
  varying vec2 vUv; varying float vFacing; varying vec3 vWorld;
  void main() {
    float along = pow(vUv.y, 1.7) * smoothstep(1.0, 0.985, vUv.y);
    float haze = 0.72 + 0.28 * sin(vWorld.y * 1.6 + vWorld.x * 0.9 - uTime * 0.7) * sin(vWorld.z * 1.2 + uTime * 0.45);
    float a = pow(vFacing, 1.7) * along * haze * uOpacity;
    a *= smoothstep(uFloor - 0.02, uFloor + 0.3, vWorld.y);
    gl_FragColor = vec4(uColor, a);
  }
`
const spotFrag = /* glsl */ `
  uniform vec3 uColor; uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float a = exp(-d * d * 3.2) * smoothstep(1.0, 0.7, d);
    gl_FragColor = vec4(uColor, a * uOpacity);
  }
`
const basicVert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`

function additive(vertexShader, fragmentShader, uniforms) {
  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  })
}

/** Cylinder strut between two points (for the truss lattice). */
function strut(a, b, r) {
  const dir = new THREE.Vector3().subVectors(b, a)
  const len = dir.length()
  const g = new THREE.CylinderGeometry(r, r, len, 6, 1, true)
  g.translate(0, len / 2, 0)
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()))
  g.translate(a.x, a.y, a.z)
  return g
}

/** Square box truss along an axis: 4 chords + zig-zag diagonals on every face. */
function boxTruss(from, to, size = 0.36, seg = 0.5) {
  const parts = []
  const axis = new THREE.Vector3().subVectors(to, from)
  const len = axis.length()
  axis.normalize()
  const up = Math.abs(axis.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)
  const u = new THREE.Vector3().crossVectors(axis, up).normalize().multiplyScalar(size / 2)
  const v = new THREE.Vector3().crossVectors(axis, u).normalize().multiplyScalar(size / 2)
  const corners = [
    u.clone().add(v),
    u.clone().sub(v),
    u.clone().negate().sub(v),
    u.clone().negate().add(v),
  ]
  corners.forEach((c) => parts.push(strut(from.clone().add(c), to.clone().add(c), 0.024)))
  const n = Math.max(1, Math.round(len / seg))
  for (let i = 0; i < n; i++) {
    const p0 = from.clone().addScaledVector(axis, (i / n) * len)
    const p1 = from.clone().addScaledVector(axis, ((i + 1) / n) * len)
    for (let f = 0; f < 4; f++) {
      const ca = corners[f]
      const cb = corners[(f + 1) % 4]
      const flip = (i + f) % 2
      parts.push(strut(p0.clone().add(flip ? ca : cb), p1.clone().add(flip ? cb : ca), 0.011))
    }
  }
  return parts
}

function glowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.25, 'rgba(255,255,255,0.55)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

const tmpPos = new THREE.Vector3()
const tmpDir = new THREE.Vector3()
const DOWN = new THREE.Vector3(0, -1, 0)

export default function StageRig({ layout, tier, scroll, reducedMotion }) {
  const engine = useBassSimulation()
  const stage = layout.stage
  const c = brandConfig.colors
  const d = sceneConfig.intro.drops

  const fixtures = useMemo(() => {
    const overhead = (tier === 'low' ? stage.overhead.filter((_, i) => i % 2 === 0) : stage.overhead).map((x) => ({
      kind: 'overhead',
      position: [x, stage.trussY - 0.32, stage.trussZ],
      side: Math.abs(x) < 0.3 ? 0 : Math.sign(x),
    }))
    const floor = (tier === 'low' ? stage.floor.slice(0, 2) : stage.floor).map(([x, z]) => ({
      kind: 'floor',
      position: [x, layout.floorY + 0.3, z],
      side: Math.sign(x),
    }))
    // power-on order: from the centre outwards, overhead first
    const all = [...overhead, ...floor]
    all.forEach((f, i) => {
      f.index = i
      f.onAt = d.lights + i * d.lightStagger
    })
    return all
  }, [stage, tier, layout.floorY, d.lights, d.lightStagger])

  const palette = useMemo(
    () => [c.accent, c.warm, c.accentLight, '#7b5cff', c.accentDeep, '#ffffff'].map((h) => new THREE.Color(h)),
    [c],
  )

  const res = useMemo(() => {
    const beamGeo = new THREE.CylinderGeometry(0.05, BEAM_RADIUS, BEAM_LENGTH, 24, 1, true)
    beamGeo.translate(0, -BEAM_LENGTH / 2, 0)
    const spotGeo = new THREE.PlaneGeometry(1, 1)
    const base = new THREE.BoxGeometry(0.44, 0.16, 0.36)
    const yokeArm = new THREE.BoxGeometry(0.05, 0.34, 0.12)
    const head = new THREE.CylinderGeometry(0.15, 0.17, 0.36, 20)
    const lens = new THREE.CircleGeometry(0.13, 20)
    lens.rotateX(Math.PI / 2)

    const trussParts = boxTruss(
      new THREE.Vector3(-stage.span / 2, stage.trussY, stage.trussZ),
      new THREE.Vector3(stage.span / 2, stage.trussY, stage.trussZ),
    )
    if (stage.towers) {
      for (const s of [-1, 1]) {
        trussParts.push(
          ...boxTruss(
            new THREE.Vector3(s * stage.towers, layout.floorY, stage.trussZ),
            new THREE.Vector3(s * stage.towers, stage.trussY + 0.18, stage.trussZ),
          ),
        )
      }
    }
    const truss = mergeGeometries(trussParts.map((g) => g.toNonIndexed()))
    trussParts.forEach((g) => g.dispose())

    const metal = new THREE.MeshStandardMaterial({ color: '#a3acb7', metalness: 0.9, roughness: 0.32 })
    const body = new THREE.MeshStandardMaterial({ color: '#0c0f14', metalness: 0.6, roughness: 0.45 })
    const glowTex = glowTexture()
    const mats = fixtures.map(() => ({
      beam: additive(beamVert, beamFrag, {
        uColor: { value: new THREE.Color() },
        uOpacity: { value: 0 },
        uFloor: { value: layout.floorY },
        uTime: { value: 0 },
      }),
      spot: additive(basicVert, spotFrag, { uColor: { value: new THREE.Color() }, uOpacity: { value: 0 } }),
      lens: new THREE.MeshBasicMaterial({ color: '#000000', toneMapped: false }),
      glow: new THREE.SpriteMaterial({
        map: glowTex,
        color: '#000000',
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    }))
    return { beamGeo, spotGeo, base, yokeArm, head, lens, truss, metal, body, glowTex, mats }
  }, [fixtures, stage, layout.floorY])

  useEffect(
    () => () => {
      ;['beamGeo', 'spotGeo', 'base', 'yokeArm', 'head', 'lens', 'truss', 'metal', 'body', 'glowTex'].forEach((k) =>
        res[k].dispose(),
      )
      res.mats.forEach((m) => Object.values(m).forEach((x) => x.dispose()))
    },
    [res],
  )

  const pans = useRef([])
  const tilts = useRef([])
  const spots = useRef([])
  const glows = useRef([])
  const stageLight = useRef()
  const state = useMemo(
    () => ({
      pan: fixtures.map(() => 0),
      tilt: fixtures.map((f) => (f.kind === 'floor' ? 0 : 0.2)),
      level: fixtures.map(() => 0),
      color: fixtures.map(() => new THREE.Color(c.accent)),
      chapter: 0,
      mix: new THREE.Color(),
    }),
    [fixtures, c.accent],
  )
  const goal = useMemo(() => new THREE.Color(), [])

  useFrame((_, delta) => {
    const t = engine.time
    const motion = reducedMotion ? 0.35 : 1
    const kick = Math.min(engine.kick, 1.2)
    const sec = engine.playing ? engine.section : 'intro'
    const bars = Math.max(1, engine.sectionBars)
    const prog = (engine.barInSection * 16 + engine.stepInBar) / (bars * 16)
    state.chapter = THREE.MathUtils.damp(state.chapter, scroll?.current.chapter ?? 0, 3, delta)
    const ch = state.chapter
    const chapterLevel = ch < 1 ? 1 - ch * 0.45 : Math.abs(ch - 3) < 1 ? 0.55 + (1 - Math.abs(ch - 3)) * 0.55 : 0.55
    const flashBar = sec === 'drop' && engine.barInSection % 2 === 0 && engine.stepInBar < 2

    let mixR = 0
    let mixG = 0
    let mixB = 0
    let mixL = 0

    fixtures.forEach((f, i) => {
      const s = f.side || (i % 2 ? 1 : -1)
      const ph = i * 0.9
      const floor = f.kind === 'floor'
      let pan = 0
      let tilt = floor ? 0 : 0.22
      let level = 0.55
      let col = i % 2 ? c.accentDeep : c.accent

      if (sec === 'groove') {
        pan = s * 0.22 + Math.sin(t * 0.55 + ph) * 0.5
        tilt = floor ? s * (0.22 + 0.16 * Math.sin(t * 0.5 + ph)) : 0.5 + Math.sin(t * 0.42 + ph * 1.4) * 0.26
        level = 0.72 + kick * 0.35
      } else if (sec === 'build') {
        const sp = 1 + prog * 4
        pan = -s * 0.32 * prog + Math.sin(t * sp + ph) * 0.3 * (1 - prog * 0.6)
        tilt = floor ? s * 0.15 * (1 - prog) + Math.sin(t * sp * 1.3 + ph) * 0.12 : 0.42 + Math.sin(t * sp * 1.2 + ph) * 0.3 * (0.4 + prog)
        level = prog > 0.94 ? 0.05 : 0.45 + prog * 0.7
        col = c.accentLight
      } else if (sec === 'drop') {
        pan = s * (0.3 + 0.5 * Math.sin(t * 2.3 + (i % 3) * 1.4))
        tilt = floor ? s * 0.42 * Math.sin(t * 2 + ph) : 0.58 + 0.42 * Math.sin(t * 1.85 + ph)
        level = 0.95 + kick * 0.85
        col = palette[(engine.bar + (i % 2) * 2) % palette.length]
      } else if (sec === 'breakdown') {
        pan = Math.sin(t * 0.25 + ph) * 0.3
        tilt = floor ? s * 0.1 : 0.32 + Math.sin(t * 0.3 + ph) * 0.1
        level = i % 2 ? 0.12 : 0.45
        col = c.accentDeep
      }

      // power-on sequence
      const on = t - f.onAt
      const power = reducedMotion ? 1 : on < 0 ? 0 : 1 + 1.6 * Math.exp(-on * 5)
      level *= power * chapterLevel

      const k = sec === 'drop' ? 6 : 3.2
      state.pan[i] = THREE.MathUtils.damp(state.pan[i], pan * motion, k, delta)
      state.tilt[i] = THREE.MathUtils.damp(state.tilt[i], tilt * (floor ? motion : 1), k, delta)
      goal.set(col)
      if (flashBar && i % 2 === engine.bar % 2 && !reducedMotion) {
        goal.set('#ffffff')
        level *= 1.5
        state.color[i].copy(goal)
        state.level[i] = level
      } else {
        state.color[i].lerp(goal, 1 - Math.exp(-6 * delta))
        state.level[i] = THREE.MathUtils.damp(state.level[i], level, 9, delta)
      }

      const L = state.level[i]
      const m = res.mats[i]
      m.beam.uniforms.uColor.value.copy(state.color[i])
      m.beam.uniforms.uOpacity.value = L * (floor ? 0.26 : 0.3)
      m.beam.uniforms.uTime.value = t
      m.lens.color.copy(state.color[i]).multiplyScalar(Math.min(2.5, 0.4 + L * 1.6))
      m.glow.color.copy(state.color[i]).multiplyScalar(Math.min(1.4, L))

      const panG = pans.current[i]
      const tiltG = tilts.current[i]
      if (panG) panG.rotation.y = state.pan[i]
      if (tiltG) {
        tiltG.rotation.x = floor ? 0 : state.tilt[i]
        tiltG.rotation.z = floor ? state.tilt[i] : 0
      }

      // floor spot where an overhead beam meets the floor
      const spot = spots.current[i]
      if (spot && tiltG) {
        tiltG.updateWorldMatrix(true, false)
        tmpPos.setFromMatrixPosition(tiltG.matrixWorld)
        tmpDir.copy(DOWN).transformDirection(tiltG.matrixWorld)
        if (tmpDir.y < -0.15) {
          const dist = (layout.floorY - tmpPos.y) / tmpDir.y
          const r = Math.min(dist, BEAM_LENGTH) * (BEAM_RADIUS / BEAM_LENGTH) * 1.1
          spot.visible = dist < BEAM_LENGTH && L > 0.01
          spot.position.set(tmpPos.x + tmpDir.x * dist, layout.floorY + 0.012, tmpPos.z + tmpDir.z * dist)
          spot.rotation.set(-Math.PI / 2, 0, Math.atan2(-tmpDir.z, tmpDir.x))
          spot.scale.set((r * 2) / Math.max(0.35, -tmpDir.y), r * 2, 1)
          m.spot.uniforms.uColor.value.copy(state.color[i])
          m.spot.uniforms.uOpacity.value = L * 0.55 * (1 - dist / BEAM_LENGTH)
        } else spot.visible = false
      }

      mixR += state.color[i].r * L
      mixG += state.color[i].g * L
      mixB += state.color[i].b * L
      mixL += L
    })

    if (stageLight.current) {
      const n = Math.max(1e-3, mixL)
      stageLight.current.color.setRGB(mixR / n, mixG / n, mixB / n)
      stageLight.current.intensity = (mixL / fixtures.length) * 5
    }
  })

  return (
    <group>
      <mesh geometry={res.truss} material={res.metal} />
      <pointLight
        ref={stageLight}
        position={[0, stage.trussY - 0.6, stage.trussZ + 1.5]}
        distance={16}
        decay={1.4}
        intensity={0}
      />
      {fixtures.map((f, i) => {
        const floor = f.kind === 'floor'
        const m = res.mats[i]
        return (
          <group key={i}>
            <group position={f.position} rotation={floor ? [0, 0, Math.PI] : [0, 0, 0]}>
              <mesh geometry={res.base} material={res.body} position={[0, 0.21, 0]} />
              <group ref={(el) => (pans.current[i] = el)}>
                <mesh geometry={res.yokeArm} material={res.body} position={[-0.2, -0.05, 0]} />
                <mesh geometry={res.yokeArm} material={res.body} position={[0.2, -0.05, 0]} />
                <group ref={(el) => (tilts.current[i] = el)} position={[0, -0.12, 0]}>
                  <mesh geometry={res.head} material={res.body} />
                  <mesh geometry={res.lens} material={m.lens} position={[0, -0.185, 0]} />
                  <sprite
                    ref={(el) => (glows.current[i] = el)}
                    material={m.glow}
                    position={[0, -0.24, 0]}
                    scale={[1.1, 1.1, 1]}
                  />
                  <mesh geometry={res.beamGeo} material={m.beam} position={[0, -0.2, 0]} renderOrder={1} />
                </group>
              </group>
            </group>
            {!floor && (
              <mesh
                ref={(el) => (spots.current[i] = el)}
                geometry={res.spotGeo}
                material={m.spot}
                visible={false}
                renderOrder={1}
              />
            )}
          </group>
        )
      })}
    </group>
  )
}
