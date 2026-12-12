import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useBassSimulation } from '../../hooks/useBassSimulation.js'
import { getCameraPath, sceneConfig } from '../../config/sceneConfig.js'

const damp = THREE.MathUtils.damp
const ease = (t) => t * t * (3 - 2 * t)

/**
 * Cinematic camera:
 *  - travels a smooth Catmull-Rom path through the rig as the page scrolls
 *    (one keyframe per website chapter, dwelling at each keyframe)
 *  - damped parallax toward the pointer (never 1:1)
 *  - slow Lissajous drift when idle or on touch devices
 *  - restrained bass impulse: a push-in on hits, a tiny smoothed tremor on drops,
 *    and a heavier jolt when a speaker lands during the opening
 *  - opening dolly that settles in during the intro
 */
export default function CameraController({ layout, pointer, parallax, scroll, reducedMotion }) {
  const engine = useBassSimulation()
  const camera = useThree((s) => s.camera)
  const cfg = sceneConfig.camera

  const path = useMemo(() => {
    const keys = getCameraPath(layout)
    return {
      count: keys.length,
      positions: new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k.position)), false, 'centripetal'),
      targets: new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k.target)), false, 'centripetal'),
      fovs: keys.map((k) => k.fov),
    }
  }, [layout])

  const chapter = useRef(scroll?.current.chapter ?? 0)
  const offset = useRef({ x: 0, y: 0 })
  const shake = useRef({ x: 0, y: 0 })
  const pos = useMemo(() => new THREE.Vector3(), [])
  const look = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, delta) => {
    const t = engine.time
    const now = performance.now() / 1000
    const p = pointer.current
    const idle = !parallax || !p.active || now - p.lastMove > cfg.idleDelay
    const motion = reducedMotion ? 0.25 : 1

    // ---- scroll path --------------------------------------------------
    const goal = Math.min(path.count - 1, Math.max(0, scroll?.current.chapter ?? 0))
    chapter.current = reducedMotion ? goal : damp(chapter.current, goal, 3.2, delta)
    const c = chapter.current
    const i = Math.min(path.count - 2, Math.floor(c))
    const local = ease(c - i)
    const u = (i + local) / (path.count - 1)
    path.positions.getPoint(u, pos)
    path.targets.getPoint(u, look)
    const fov = THREE.MathUtils.lerp(path.fovs[i], path.fovs[i + 1], local)
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }

    // ---- pointer parallax / idle drift --------------------------------
    let tx
    let ty
    if (idle) {
      tx = Math.sin(t * 0.13) * cfg.idleAmplitude.x * motion
      ty = Math.sin(t * 0.21 + 1.2) * cfg.idleAmplitude.y * motion
    } else {
      tx = p.x * cfg.parallax.x * motion
      ty = p.y * cfg.parallax.y * motion
    }
    // closer framings get less parallax so the subject stays composed
    const reach = c > 0.5 ? 0.55 : 1
    const k = idle ? cfg.damping * 0.35 : cfg.damping
    offset.current.x = damp(offset.current.x, tx * reach, k, delta)
    offset.current.y = damp(offset.current.y, ty * reach, k, delta)

    // ---- bass impulse (disabled for reduced motion) -------------------
    const impulse = reducedMotion ? 0 : engine.impact * cfg.impulse
    const tremor = reducedMotion ? 0 : engine.drop * cfg.shake
    // speaker landings: a short, heavy jolt (mostly vertical)
    const jolt = reducedMotion ? 0 : engine.shock * engine.shock * 0.16
    shake.current.x = damp(shake.current.x, Math.sin(t * 31) * tremor + Math.sin(t * 43) * jolt * 0.5, 18, delta)
    shake.current.y = damp(shake.current.y, Math.cos(t * 27) * tremor + Math.cos(t * 51) * jolt - jolt * 0.4, 22, delta)

    // ---- opening dolly ------------------------------------------------
    const introEase = 1 - Math.pow(1 - engine.intro, 3)
    const dolly = reducedMotion ? 0 : (1 - introEase) * 2.2

    // push-in direction = along the view axis
    const dx = look.x - pos.x
    const dy = look.y - pos.y
    const dz = look.z - pos.z
    const len = Math.hypot(dx, dy, dz) || 1
    const push = impulse - dolly

    camera.position.set(
      pos.x + offset.current.x + shake.current.x + (dx / len) * push,
      pos.y + offset.current.y + shake.current.y + (dy / len) * push - impulse * 0.25,
      pos.z + (dz / len) * push,
    )
    camera.lookAt(look.x + offset.current.x * 0.15, look.y + offset.current.y * 0.1, look.z)
  })

  return null
}
