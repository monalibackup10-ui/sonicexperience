import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { useBassSimulation, WAVE_SLOTS } from '../../hooks/useBassSimulation.js'
import { brandConfig } from '../../config/brandConfig.js'
import { sceneConfig, SUB_DIMENSIONS } from '../../config/sceneConfig.js'

/**
 * Sound-wave visualisation. A small pool of shader rings is recycled:
 *  - a vertical pressure ring expanding from the subwoofer cone
 *  - a matching ripple of light travelling across the floor
 *  - a halo hugging the driver's mounting ring that flares on every hit
 * Rings are soft gaussian bands with a faint trailing haze (the "distortion"
 * behind a pressure front) — no hard neon lines.
 */

const ringVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const ringFragment = /* glsl */ `
  uniform float uRadius;
  uniform float uWidth;
  uniform float uOpacity;
  uniform float uHalfSize;
  uniform float uInner;
  uniform float uTrail;
  uniform vec3 uColor;
  uniform vec3 uColor2;
  varying vec2 vUv;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0 * uHalfSize;
    float r = length(p);
    float ring = exp(-pow((r - uRadius) / uWidth, 2.0));
    float trail = smoothstep(uRadius - uWidth * 7.0, uRadius, r) * step(r, uRadius) * uTrail;
    float edge = 1.0 - smoothstep(uHalfSize * 0.65, uHalfSize, r);
    float inner = smoothstep(uInner, uInner + 0.25, r);
    float a = (ring + trail) * uOpacity * edge * inner;
    vec3 col = mix(uColor2, uColor, ring);
    gl_FragColor = vec4(col, a);
  }
`

function makeRingMaterial({ halfSize, inner = 0, trail = 0.1, color, color2 }) {
  return new THREE.ShaderMaterial({
    vertexShader: ringVertex,
    fragmentShader: ringFragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uRadius: { value: 0 },
      uWidth: { value: 0.12 },
      uOpacity: { value: 0 },
      uHalfSize: { value: halfSize },
      uInner: { value: inner },
      uTrail: { value: trail },
      uColor: { value: new THREE.Color(color) },
      uColor2: { value: new THREE.Color(color2 ?? color) },
    },
  })
}

export default function SoundWaves({ origin, floorY, subScale = 1, reducedMotion }) {
  const engine = useBassSimulation()
  const cfg = sceneConfig.waves
  const driverR = SUB_DIMENSIONS.driverRadius * subScale
  const V_HALF = 9
  const F_HALF = 11

  const pool = useMemo(() => {
    const c = brandConfig.colors
    return Array.from({ length: cfg.poolSize }, () => ({
      start: -100,
      strength: 0,
      heavy: false,
      vertical: makeRingMaterial({ halfSize: V_HALF, inner: driverR * 1.02, trail: 0.12, color: c.accentLight, color2: c.accentDeep }),
      floor: makeRingMaterial({ halfSize: F_HALF, trail: 0.16, color: c.accent, color2: c.accentDeep }),
    }))
  }, [cfg.poolSize, driverR])

  const halo = useMemo(
    () => makeRingMaterial({ halfSize: driverR * 1.6, trail: 0, color: brandConfig.colors.accentLight }),
    [driverR],
  )

  useEffect(
    () => () => {
      pool.forEach((p) => {
        p.vertical.dispose()
        p.floor.dispose()
      })
      halo.dispose()
    },
    [pool, halo],
  )

  const processed = useRef(0)
  const next = useRef(0)
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 1), [])
  useEffect(() => () => geo.dispose(), [geo])

  useFrame(() => {
    // claim pool rings for newly emitted pulses
    while (processed.current < engine.waveCount) {
      const slot = processed.current % WAVE_SLOTS
      const ring = pool[next.current % pool.length]
      ring.start = engine.waveTimes[slot]
      ring.strength = engine.waveStrengths[slot]
      ring.heavy = engine.waveHeavy[slot] === 1
      next.current++
      processed.current++
    }

    const motion = reducedMotion ? 0.4 : 1
    for (const ring of pool) {
      const age = engine.time - ring.start
      const alive = age >= 0 && age < cfg.life
      const life = alive ? 1 - age / cfg.life : 0
      const fade = life * life
      const s = Math.min(ring.strength, 1.2)
      const radius = driverR + age * cfg.speed * (ring.heavy ? 1.1 : 0.9)
      const uv = ring.vertical.uniforms
      uv.uRadius.value = radius
      uv.uWidth.value = 0.08 + age * 0.22
      uv.uOpacity.value = alive ? fade * s * cfg.opacity * motion * (ring.heavy ? 1.25 : 0.8) : 0
      const uf = ring.floor.uniforms
      uf.uRadius.value = age * cfg.speed * 0.95 + 0.4
      uf.uWidth.value = 0.1 + age * 0.3
      uf.uOpacity.value = alive ? fade * s * cfg.floorOpacity * motion : 0
    }

    halo.uniforms.uRadius.value = driverR * 1.13 + Math.min(engine.kick, 1) * 0.06
    halo.uniforms.uWidth.value = 0.035 + engine.kick * 0.05
    halo.uniforms.uOpacity.value = (0.12 + Math.min(engine.kick, 1.2) * 0.75) * engine.gain
  })

  return (
    <group>
      {pool.map((ring, i) => (
        <group key={i}>
          <mesh
            geometry={geo}
            material={ring.vertical}
            position={[origin[0], origin[1], origin[2] + 0.06]}
            scale={[V_HALF * 2, V_HALF * 2, 1]}
            renderOrder={3}
          />
          <mesh
            geometry={geo}
            material={ring.floor}
            position={[origin[0], floorY + 0.01, origin[2] - 0.4]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[F_HALF * 2, F_HALF * 2, 1]}
            renderOrder={1}
          />
        </group>
      ))}
      <mesh
        geometry={geo}
        material={halo}
        position={[origin[0], origin[1], origin[2] + 0.03]}
        scale={[driverR * 3.2, driverR * 3.2, 1]}
        renderOrder={3}
      />
    </group>
  )
}
