import { useEffect, useRef } from 'react'

/**
 * Tracks the pointer as a normalised (-1…1) vector WITHOUT triggering React
 * renders. Consumers read `ref.current` inside useFrame and apply their own
 * damping. Touch drags are supported (gentle) and `lastMove` lets the camera
 * fall back to an idle drift.
 */
export function useMouseParallax({ enabled = true, touch = true } = {}) {
  const state = useRef({ x: 0, y: 0, lastMove: -Infinity, active: false })

  useEffect(() => {
    const s = state.current
    if (!enabled) return undefined

    const set = (clientX, clientY, scale = 1) => {
      s.x = ((clientX / window.innerWidth) * 2 - 1) * scale
      s.y = (-(clientY / window.innerHeight) * 2 + 1) * scale
      s.lastMove = performance.now() / 1000
      s.active = true
    }
    const onPointer = (e) => {
      if (e.pointerType === 'touch') return
      set(e.clientX, e.clientY)
    }
    const onTouch = (e) => {
      const t = e.touches[0]
      if (t) set(t.clientX, t.clientY, 0.6)
    }
    const onLeave = () => {
      s.active = false
    }

    window.addEventListener('pointermove', onPointer, { passive: true })
    document.addEventListener('pointerleave', onLeave)
    if (touch) window.addEventListener('touchmove', onTouch, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onPointer)
      document.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('touchmove', onTouch)
    }
  }, [enabled, touch])

  return state
}
