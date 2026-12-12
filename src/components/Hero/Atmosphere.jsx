import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useBassSimulation } from '../../hooks/useBassSimulation.js'
import { brandConfig } from '../../config/brandConfig.js'

/**
 * Atmospheric depth: a soft back-glow wall, faint volumetric stage beams and
 * a few rare light streaks drifting through the foreground.
 */

const glowFrag = /* glsl */ `
  uniform vec3 uColor; uniform vec3 uColor2; uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * vec2(2.0, 2.0);
    float r = length(p * vec2(0.75, 1.2));
    float a = exp(-r * r * 2.2) * smoothstep(0.0, 0.45, vUv.y);
    vec3 col = mix(uColor2, uColor, exp(-r * r * 6.0));
    gl_FragColor = vec4(col, a * uOpacity);
  }
`
const beamVert = /* glsl */ `
  varying vec2 vUv; varying float vFacing;
  void main() {
    vUv = uv;
    vec3 n = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vFacing = abs(dot(n, normalize(-mv.xyz)));
    gl_Position = projectionMatrix * mv;
  }
`
const beamFrag = /* glsl */ `
  uniform vec3 uColor; uniform float uOpacity;
  varying vec2 vUv; varying float vFacing;
  void main() {
    float along = smoothstep(0.0, 0.55, vUv.y) * smoothstep(1.0, 0.85, vUv.y);
    float a = pow(vFacing, 2.5) * along * uOpacity;
    gl_FragColor = vec4(uColor, a);
  }
`
const streakFrag = /* glsl */ `
  uniform vec3 uColor; uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    float core = exp(-pow((vUv.y - 0.5) * 9.0, 2.0));
    float tail = smoothstep(0.0, 0.85, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
    gl_FragColor = vec4(uColor, core * tail * uOpacity);
  }
`
const basicVert = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`

function additive(fragmentShader, uniforms, vertexShader = basicVert) {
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

const BEAMS = [
  { pos: [-4.6, 7.5, -3.5], rot: [0, 0, -0.32], color: 'accent' },
  { pos: [4.6, 7.5, -3.5], rot: [0, 0, 0.32], color: 'accentDeep' },
  { pos: [-1.6, 8, -7], rot: [0.12, 0, -0.1], color: 'accentLight' },
  { pos: [1.6, 8, -7], rot: [0.12, 0, 0.1], color: 'accent' },
]

export default function Atmosphere({ showStreaks = true, scroll, reducedMotion }) {
  const engine = useBassSimulation()
  const c = brandConfig.colors

  const mats = useMemo(() => {
    const glow = additive(glowFrag, {
      uColor: { value: new THREE.Color(c.accent) },
      uColor2: { value: new THREE.Color(c.accentDeep) },
      uOpacity: { value: 0 },
    })
    const beams = BEAMS.map((b) =>
      additive(beamFrag, { uColor: { value: new THREE.Color(c[b.color]) }, uOpacity: { value: 0 } }, beamVert),
    )
    const streaks = Array.from({ length: 3 }, () =>
      additive(streakFrag, { uColor: { value: new THREE.Color(c.accentLight) }, uOpacity: { value: 0 } }),
    )
    return { glow, beams, streaks }
  }, [c])

  const geos = useMemo(() => {
    const beam = new THREE.CylinderGeometry(0.15, 1.6, 12, 24, 1, true)
    // uv.y = 1 at the top (source) → flip so the beam fades out at the bottom
    return { plane: new THREE.PlaneGeometry(1, 1), beam }
  }, [])

  useEffect(
    () => () => {
      mats.glow.dispose()
      mats.beams.forEach((m) => m.dispose())
      mats.streaks.forEach((m) => m.dispose())
      geos.plane.dispose()
      geos.beam.dispose()
    },
    [mats, geos],
  )

  // streak state lives outside React
  const streakState = useMemo(
    () => Array.from({ length: 3 }, (_, i) => ({ t: -1, next: 3 + i * 4.5, y: 0, z: 0, speed: 10, dir: 1 })),
    [],
  )
  const streakRefs = useMemo(() => Array.from({ length: 3 }, () => ({ current: null })), [])

  const chapter = useMemo(() => ({ value: 0 }), [])

  useFrame((_, delta) => {
    chapter.value = THREE.MathUtils.damp(chapter.value, scroll?.current.chapter ?? 0, 3, delta)
    const beamBoost = 1 + Math.max(0, 1 - Math.abs(chapter.value - 3)) * 2.6
    const i = engine.intro
    const reveal = THREE.MathUtils.smoothstep(i, 0.1, 0.8)
    const kick = Math.min(engine.kick, 1.2)
    mats.glow.uniforms.uOpacity.value = reveal * (0.13 + engine.energy * 0.14 + engine.drop * 0.1)
    mats.beams.forEach((m, k) => {
      m.uniforms.uOpacity.value = reveal * beamBoost * (0.05 + kick * 0.04 + Math.sin(engine.time * 0.4 + k) * 0.012)
    })

    if (!showStreaks || reducedMotion) return
    streakState.forEach((s, k) => {
      const mesh = streakRefs[k].current
      if (!mesh) return
      if (s.t < 0) {
        s.next -= delta
        if (s.next <= 0 && engine.intro >= 1) {
          s.t = 0
          s.y = -0.5 + Math.random() * 3.5
          s.z = 2.5 + Math.random() * 3
          s.dir = Math.random() < 0.5 ? -1 : 1
          s.speed = 9 + Math.random() * 6
        }
        mats.streaks[k].uniforms.uOpacity.value = 0
        return
      }
      s.t += delta
      const x = -s.dir * 10 + s.dir * s.t * s.speed
      mesh.position.set(x, s.y, s.z)
      mesh.scale.x = s.dir * 3.2
      const life = Math.sin(Math.min(1, s.t / 1.4) * Math.PI)
      mats.streaks[k].uniforms.uOpacity.value = life * 0.32
      if (s.t > 1.4) {
        s.t = -1
        s.next = 5 + Math.random() * 7
      }
    })
  })

  return (
    <group>
      <mesh geometry={geos.plane} material={mats.glow} position={[0, 3.2, -15]} scale={[36, 20, 1]} renderOrder={-1} />
      {BEAMS.map((b, k) => (
        <mesh key={k} geometry={geos.beam} material={mats.beams[k]} position={b.pos} rotation={b.rot} renderOrder={-1} />
      ))}
      {showStreaks &&
        streakRefs.map((ref, k) => (
          <mesh key={k} ref={ref} geometry={geos.plane} material={mats.streaks[k]} scale={[3.2, 0.06, 1]} position={[0, -100, 0]} />
        ))}
    </group>
  )
}
