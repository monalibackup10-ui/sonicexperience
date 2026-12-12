import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useBassSimulation } from '../../hooks/useBassSimulation.js'

/**
 * Drop-in choreography for the opening.
 *
 *  mode "fall"  — gravity drop (y ∝ t²), hits the floor, tiny bounce and
 *                 wobble, then reports the landing to the bass engine
 *                 (camera shock, dust burst, sound).
 *  mode "lower" — flown rigging: lowered on chain motors, eases in with a
 *                 slight overshoot and a damped pendulum sway.
 *
 * Driven by engine.time inside useFrame (no React renders). With reduced
 * motion everything is simply in place.
 */
export default function DropIn({
  delay = 0,
  duration = 0.6,
  height = 9,
  mode = 'fall',
  land = 0,
  landAt,
  radius = 1,
  reducedMotion,
  children,
}) {
  const engine = useBassSimulation()
  const ref = useRef()
  const landed = useRef(false)

  useFrame(() => {
    const g = ref.current
    if (!g) return
    if (reducedMotion) {
      g.position.y = 0
      g.rotation.z = 0
      g.visible = true
      return
    }
    const t = engine.time - delay
    if (!engine.running || t < 0) {
      g.visible = false
      g.position.y = height
      return
    }
    g.visible = true

    if (mode === 'lower') {
      const k = Math.min(1, t / duration)
      // easeOutBack with a small overshoot (motors stop, chains stretch)
      const c1 = 0.9
      const e = 1 + (c1 + 1) * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2)
      g.position.y = height * (1 - e)
      const tau = Math.max(0, t - duration * 0.75)
      g.rotation.z = 0.022 * Math.exp(-1.6 * tau) * Math.sin(4.2 * tau) * (k > 0.75 ? 1 : 0)
      return
    }

    if (t < duration) {
      const k = t / duration
      g.position.y = height * (1 - k * k)
      g.rotation.z = 0
      return
    }
    const tau = t - duration
    if (!landed.current) {
      landed.current = true
      if (land > 0 && landAt) engine.land(land, landAt[0], landAt[1], landAt[2], radius)
    }
    g.position.y = 0.085 * Math.exp(-9 * tau) * Math.abs(Math.sin(17 * tau))
    g.rotation.z = 0.018 * Math.exp(-7 * tau) * Math.sin(21 * tau)
  })

  return (
    <group ref={ref} position-y={reducedMotion ? 0 : height} visible={!!reducedMotion}>
      {children}
    </group>
  )
}
