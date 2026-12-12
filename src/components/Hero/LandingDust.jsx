import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { LAND_SLOTS, useBassSimulation } from '../../hooks/useBassSimulation.js'
import { brandConfig } from '../../config/brandConfig.js'

/**
 * Floor dust kicked up when a speaker lands. One Points draw call; each
 * particle belongs to a landing slot and its whole flight (outward burst,
 * lift, settle, fade) is computed in the vertex shader from the landing time.
 */
const vertexShader = /* glsl */ `
  #define SLOTS ${LAND_SLOTS}
  uniform float uTime;
  uniform float uLandT[SLOTS];
  uniform vec4 uLand[SLOTS];
  uniform float uLandS[SLOTS];
  uniform float uPixelRatio;
  attribute vec4 aSeed;
  attribute float aSlot;
  varying float vAlpha;

  void main() {
    float t0 = -100.0; vec4 L = vec4(0.0); float S = 0.0;
    for (int i = 0; i < SLOTS; i++) {
      if (abs(aSlot - float(i)) < 0.5) { t0 = uLandT[i]; L = uLand[i]; S = uLandS[i]; }
    }
    float age = uTime - t0;
    float life = 2.4;
    if (age < 0.0 || age > life || S <= 0.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      gl_PointSize = 0.0;
      vAlpha = 0.0;
      return;
    }
    float ang = aSeed.x * 6.2831853;
    vec2 dir = vec2(cos(ang), sin(ang));
    // start around the footprint edge
    float r0 = L.w * (0.75 + aSeed.y * 0.45);
    float speed = (1.2 + aSeed.z * 3.4) * (0.4 + S);
    float drag = 2.6;
    float r = r0 + speed * (1.0 - exp(-drag * age)) / drag;
    float lift = (0.25 + aSeed.w * aSeed.w * 1.6) * (0.35 + S);
    float y = lift * (1.0 - exp(-3.2 * age)) + 0.05 * sin(age * 2.0 + aSeed.x * 20.0) * age;
    vec3 p = vec3(L.x + dir.x * r, L.y + 0.02 + y, L.z + dir.y * r * 0.85);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    float size = (5.0 + aSeed.z * 10.0) * (0.6 + age * 0.6);
    gl_PointSize = min(size * uPixelRatio * (10.0 / -mv.z), 40.0 * uPixelRatio);
    float k = age / life;
    vAlpha = smoothstep(0.0, 0.06, age) * (1.0 - k) * (1.0 - k) * (0.18 + 0.22 * S);
  }
`
const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(uColor, a * a * vAlpha);
  }
`

export default function LandingDust({ count = 900 }) {
  const engine = useBassSimulation()
  const gl = useThree((s) => s.gl)

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const seeds = new Float32Array(count * 4)
    const slots = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      for (let k = 0; k < 4; k++) seeds[i * 4 + k] = Math.random()
      slots[i] = i % LAND_SLOTS
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4))
    g.setAttribute('aSlot', new THREE.BufferAttribute(slots, 1))
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 50)
    return g
  }, [count])

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uLandT: { value: new Float32Array(LAND_SLOTS).fill(-100) },
          uLand: { value: Array.from({ length: LAND_SLOTS }, () => new THREE.Vector4()) },
          uLandS: { value: new Float32Array(LAND_SLOTS) },
          uPixelRatio: { value: gl.getPixelRatio() },
          uColor: { value: new THREE.Color(brandConfig.colors.dust).multiplyScalar(0.8) },
        },
      }),
    [gl],
  )

  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])

  useFrame((state) => {
    const u = material.uniforms
    u.uTime.value = engine.time
    u.uLandT.value.set(engine.landTimes)
    u.uLandS.value.set(engine.landStrengths)
    for (let i = 0; i < LAND_SLOTS; i++) {
      const o = i * 4
      u.uLand.value[i].set(engine.landPos[o], engine.landPos[o + 1], engine.landPos[o + 2], engine.landPos[o + 3])
    }
    u.uPixelRatio.value = state.gl.getPixelRatio()
  })

  return <points geometry={geometry} material={material} frustumCulled={false} />
}
