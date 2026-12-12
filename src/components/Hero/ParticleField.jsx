import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useBassSimulation, WAVE_SLOTS } from '../../hooks/useBassSimulation.js'
import { brandConfig } from '../../config/brandConfig.js'
import { sceneConfig } from '../../config/sceneConfig.js'

/**
 * Bass-reactive dust: one THREE.Points draw call per layer, all motion on the
 * GPU. The CPU only updates a handful of uniforms per frame.
 *
 * Per-particle behaviour (vertex shader):
 *  - slow 3D drift + upward float with wrap-around
 *  - low-frequency shiver tied to the cone breathing
 *  - radial push away from the subwoofer on kicks
 *  - displacement + glow when an expanding sound-wave front passes through
 *  - a share of particles orbit the subwoofer axis in circular wave paths
 *  - particles near the pointer ray are pushed aside and swirl around it
 */

const vertexShader = /* glsl */ `
  #define WAVES ${WAVE_SLOTS}
  uniform float uTime;
  uniform float uKick;
  uniform float uLow;
  uniform float uMid;
  uniform float uEnergy;
  uniform float uOpacity;
  uniform float uPixelRatio;
  uniform float uSize;
  uniform float uResponse;
  uniform float uWaveSpeed;
  uniform float uWaveT[WAVES];
  uniform float uWaveS[WAVES];
  uniform vec3 uOrigin;
  uniform vec3 uCenter;
  uniform vec3 uHalf;
  uniform float uNear;
  uniform float uFar;
  uniform vec3 uRayO;
  uniform vec3 uRayD;
  uniform float uPointer;

  attribute vec4 aSeed;
  attribute float aType;

  varying float vAlpha;
  varying float vTint;
  varying float vGlow;

  void main() {
    vec3 p;
    float t = uTime;

    if (aType > 0.5) {
      // orbital rings around the subwoofer axis: position = (radius, angle, z-offset)
      float dir = aSeed.y > 0.5 ? 1.0 : -1.0;
      float r = position.x * (1.0 + uKick * 0.14 * uResponse);
      float a = position.y + t * (0.04 + aSeed.x * 0.07) * dir;
      p = uOrigin + vec3(cos(a) * r, sin(a) * r * 0.94, position.z);
      p.z += sin(a * 3.0 + t * 0.6 + aSeed.z * 6.2831) * 0.08;
    } else {
      p = position;
      // upward float with seamless wrap inside the volume
      float rise = t * (0.035 + aSeed.w * 0.05);
      p.y = mod(p.y - uCenter.y + uHalf.y + rise, uHalf.y * 2.0) - uHalf.y + uCenter.y;
      p += vec3(
        sin(t * 0.19 + aSeed.x * 6.2831),
        cos(t * 0.15 + aSeed.y * 6.2831) * 0.6,
        sin(t * 0.12 + aSeed.z * 6.2831)
      ) * 0.28;
    }

    // low-frequency shiver
    vec3 rnd = normalize(aSeed.xyz - 0.5 + 0.0001);
    p += rnd * (uLow * 0.02 + uMid * 0.018 * sin(t * 47.0 + aSeed.w * 40.0)) * uResponse;

    // radial bass push
    vec3 d = p - uOrigin;
    float dist = length(d);
    vec3 dir = d / max(dist, 0.001);
    float fall = 1.0 / (1.0 + dist * dist * 0.06);
    p += dir * uKick * uResponse * 0.5 * fall;

    // sound-wave fronts
    float glow = 0.0;
    for (int i = 0; i < WAVES; i++) {
      float age = t - uWaveT[i];
      if (age < 0.0 || age > 3.5) continue;
      float R = age * uWaveSpeed;
      float band = exp(-pow((dist - R) / 0.65, 2.0));
      float fade = 1.0 - age / 3.5;
      fade *= fade;
      p += dir * band * fade * uWaveS[i] * uResponse * 0.42;
      glow += band * fade * uWaveS[i];
    }

    // pointer: push away from the camera→cursor ray and swirl around it
    if (uPointer > 0.001) {
      vec3 w = p - uRayO;
      float along = dot(w, uRayD);
      vec3 off = w - uRayD * along;
      float dd = length(off);
      float R = 0.75 + along * 0.05;
      float f = exp(-(dd * dd) / (R * R)) * uPointer * step(0.0, along);
      vec3 nrm = off / max(dd, 0.001);
      vec3 tang = cross(uRayD, nrm);
      float spin = sin(t * 2.4 + aSeed.w * 6.2831) * 0.5 + 0.6;
      p += nrm * f * R * 0.85 + tang * f * R * spin * 0.9;
      glow += f * 0.55;
    }

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    float depth = -mv.z;
    float bright = pow(aSeed.w, 9.0);
    float size = uSize * (0.5 + aSeed.z * 0.7 + bright * 1.1) * (1.0 + glow * 0.5);
    gl_PointSize = min(size * uPixelRatio * (10.0 / depth), 28.0 * uPixelRatio);
    gl_Position = projectionMatrix * mv;

    float depthFade = smoothstep(uNear, uNear + 2.0, depth) * (1.0 - smoothstep(uFar * 0.55, uFar, depth));
    vAlpha = (0.2 + 0.6 * bright) * depthFade * uOpacity * (0.65 + uEnergy * 0.55 + glow * 0.9);
    vTint = aSeed.x;
    vGlow = glow;
  }
`

const fragmentShader = /* glsl */ `
  uniform vec3 uDust;
  uniform vec3 uAccent;
  uniform vec3 uWarm;
  varying float vAlpha;
  varying float vTint;
  varying float vGlow;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    a *= a;
    vec3 col = uDust;
    if (vTint > 0.78) col = mix(uDust, uAccent, 0.75);
    else if (vTint < 0.06) col = mix(uDust, uWarm, 0.6);
    col = mix(col, uAccent, clamp(vGlow * 0.6, 0.0, 0.7));
    gl_FragColor = vec4(col, a * vAlpha);
  }
`

function buildGeometry({ count, bounds, origin, orbitalShare, foreground }) {
  const positions = new Float32Array(count * 3)
  const seeds = new Float32Array(count * 4)
  const types = new Float32Array(count)
  const [cx, cy, cz] = bounds.center
  const [hx, hy, hz] = bounds.half

  for (let i = 0; i < count; i++) {
    const orbital = !foreground && Math.random() < orbitalShare
    types[i] = orbital ? 1 : 0
    if (orbital) {
      positions[i * 3] = 1.25 + Math.pow(Math.random(), 0.7) * 3.6 // radius
      positions[i * 3 + 1] = Math.random() * Math.PI * 2 // angle
      positions[i * 3 + 2] = 0.15 + Math.random() * 2.2 // z offset from cone
    } else if (foreground) {
      positions[i * 3] = (Math.random() * 2 - 1) * 5
      positions[i * 3 + 1] = cy + (Math.random() * 2 - 1) * hy
      positions[i * 3 + 2] = 3 + Math.random() * 5
    } else {
      positions[i * 3] = cx + (Math.random() * 2 - 1) * hx
      positions[i * 3 + 1] = cy + (Math.random() * 2 - 1) * hy
      positions[i * 3 + 2] = cz + (Math.random() * 2 - 1) * hz
    }
    seeds[i * 4] = Math.random()
    seeds[i * 4 + 1] = Math.random()
    seeds[i * 4 + 2] = Math.random()
    seeds[i * 4 + 3] = Math.random()
  }

  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4))
  g.setAttribute('aType', new THREE.BufferAttribute(types, 1))
  // particles move in the shader → generous static bounds, no per-frame culling cost
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(...origin), 40)
  return g
}

function useParticleLayer({ count, bounds, origin, foreground }) {
  const gl = useThree((s) => s.gl)
  const geometry = useMemo(
    () =>
      buildGeometry({ count, bounds, origin, orbitalShare: sceneConfig.particles.orbitalShare, foreground }),
    // bounds/origin are derived from layout; key by values to avoid churn
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [count, foreground, JSON.stringify(bounds), origin.join(',')],
  )
  const material = useMemo(() => {
    const c = brandConfig.colors
    return new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uKick: { value: 0 },
        uLow: { value: 0 },
        uMid: { value: 0 },
        uEnergy: { value: 0 },
        uOpacity: { value: 0 },
        uPixelRatio: { value: gl.getPixelRatio() },
        uSize: { value: sceneConfig.particles.size * (foreground ? 2.2 : 1) },
        uResponse: { value: sceneConfig.particles.response * (foreground ? 0.5 : 1) },
        uWaveSpeed: { value: sceneConfig.waves.speed },
        uWaveT: { value: new Float32Array(WAVE_SLOTS).fill(-100) },
        uWaveS: { value: new Float32Array(WAVE_SLOTS) },
        uOrigin: { value: new THREE.Vector3() },
        uCenter: { value: new THREE.Vector3(...bounds.center) },
        uHalf: { value: new THREE.Vector3(...bounds.half) },
        uNear: { value: foreground ? 2.5 : 1.0 },
        uFar: { value: foreground ? 14 : 30 },
        uDust: { value: new THREE.Color(c.dust) },
        uAccent: { value: new THREE.Color(c.accent) },
        uWarm: { value: new THREE.Color(c.warm) },
        uRayO: { value: new THREE.Vector3() },
        uRayD: { value: new THREE.Vector3(0, 0, -1) },
        uPointer: { value: 0 },
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [foreground])

  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])

  // keep volume uniforms in sync with responsive layout
  material.uniforms.uOrigin.value.set(...origin)
  material.uniforms.uCenter.value.set(...bounds.center)
  material.uniforms.uHalf.value.set(...bounds.half)
  return { geometry, material }
}

const ndc = new THREE.Vector2()
const raycaster = new THREE.Raycaster()
const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)
const hit = new THREE.Vector3()

export default function ParticleField({ layout, origin, quality, pointer, reducedMotion }) {
  const engine = useBassSimulation()
  const fgGroup = useRef()
  const cursorLight = useRef()
  const pointerAmt = useRef(0)
  const main = useParticleLayer({ count: quality.particles, bounds: layout.particleBounds, origin, foreground: false })
  const fg = useParticleLayer({
    count: quality.foregroundParticles,
    bounds: layout.particleBounds,
    origin,
    foreground: true,
  })

  useFrame((state, delta) => {
    // ---- pointer ray (world space) ------------------------------------
    const pt = pointer?.current
    const now = performance.now() / 1000
    const live = pt && pt.active && now - pt.lastMove < 2.2 && !reducedMotion
    pointerAmt.current = THREE.MathUtils.damp(pointerAmt.current, live ? 1 : 0, live ? 5 : 1.5, delta)
    if (pt) {
      ndc.set(pt.x, pt.y)
      raycaster.setFromCamera(ndc, state.camera)
    }
    const light = cursorLight.current
    if (light) {
      plane.constant = -(origin[2] + 0.9)
      if (raycaster.ray.intersectPlane(plane, hit)) light.position.lerp(hit, 1 - Math.exp(-10 * delta))
      light.intensity = pointerAmt.current * engine.intro * (3.2 + Math.min(engine.kick, 1) * 2)
    }

    const intro = engine.intro
    const opacity = THREE.MathUtils.smoothstep(intro, 0.28, 0.8)
    const motion = reducedMotion ? 0.3 : 1
    for (const layer of [main, fg]) {
      const u = layer.material.uniforms
      u.uTime.value = engine.time * (reducedMotion ? 0.5 : 1)
      u.uKick.value = Math.min(engine.kick, 1.3) * motion
      u.uLow.value = engine.low * engine.gain * motion
      u.uMid.value = engine.mid * engine.gain * motion
      u.uEnergy.value = engine.energy
      u.uOpacity.value = opacity
      u.uPixelRatio.value = state.gl.getPixelRatio()
      u.uWaveT.value.set(engine.waveTimes)
      for (let i = 0; i < WAVE_SLOTS; i++) u.uWaveS.value[i] = engine.waveStrengths[i] * motion
      u.uRayO.value.copy(raycaster.ray.origin)
      u.uRayD.value.copy(raycaster.ray.direction)
      u.uPointer.value = pointerAmt.current * (layer === fg ? 0.6 : 1)
    }
    // foreground layer drifts against the pointer for extra parallax depth
    if (fgGroup.current && pointer) {
      const p = pointer.current
      const g = fgGroup.current
      g.position.x = THREE.MathUtils.damp(g.position.x, -p.x * 0.35, 2, delta)
      g.position.y = THREE.MathUtils.damp(g.position.y, -p.y * 0.2, 2, delta)
    }
  })

  return (
    <>
      <points geometry={main.geometry} material={main.material} frustumCulled={false} />
      {/* soft light that follows the cursor across the speakers */}
      <pointLight ref={cursorLight} color={brandConfig.colors.accentLight} distance={5.5} decay={2} intensity={0} />
      <group ref={fgGroup}>
        <points geometry={fg.geometry} material={fg.material} frustumCulled={false} renderOrder={2} />
      </group>
    </>
  )
}
