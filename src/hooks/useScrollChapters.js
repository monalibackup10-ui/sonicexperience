import { useEffect, useRef } from 'react'
import Lenis from 'lenis'

/**
 * Maps page scroll to a fractional chapter index (0 = first section,
 * 1.5 = halfway between the second and third…) stored in a ref, so the 3D
 * camera can follow scroll without any React re-renders.
 *
 * Adds Lenis inertial smooth scrolling (off for reduced motion) and exposes
 * `scrollTo(id)` for navigation.
 */
export function useScrollChapters(ids, { smooth = true } = {}) {
  const state = useRef({ chapter: 0, active: 0, lenis: null, listeners: new Set() })

  useEffect(() => {
    const s = state.current
    let tops = []

    const measure = () => {
      tops = ids.map((id) => {
        const el = document.getElementById(id)
        return el ? el.getBoundingClientRect().top + window.scrollY : 0
      })
      update()
    }

    const update = () => {
      // chapter i is fully reached when its section's top is 20% from the viewport top
      const lead = window.innerHeight * 0.2
      const y = window.scrollY
      let c = 0
      for (let i = 0; i < tops.length; i++) {
        const start = i === 0 ? 0 : tops[i] - lead
        const end = i + 1 < tops.length ? tops[i + 1] - lead : Infinity
        if (y >= start && y < end) {
          c = end === Infinity ? i : i + (y - start) / Math.max(1, end - start)
          break
        }
      }
      s.chapter = Math.min(tops.length - 1, Math.max(0, c))
      const active = Math.min(tops.length - 1, Math.round(s.chapter))
      if (active !== s.active) {
        s.active = active
        s.listeners.forEach((fn) => fn(active))
      }
    }

    let lenis = null
    let raf = 0
    if (smooth) {
      lenis = new Lenis({ duration: 1.15, smoothWheel: true, wheelMultiplier: 0.9 })
      s.lenis = lenis
      const loop = (time) => {
        lenis.raf(time)
        raf = requestAnimationFrame(loop)
      }
      raf = requestAnimationFrame(loop)
    }

    const ro = new ResizeObserver(measure)
    ro.observe(document.body)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', measure)
    measure()

    return () => {
      cancelAnimationFrame(raf)
      lenis?.destroy()
      s.lenis = null
      ro.disconnect()
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', measure)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.join('|'), smooth])

  const api = useRef({
    state,
    scrollTo(id) {
      const el = document.getElementById(id)
      if (!el) return
      const lenis = state.current.lenis
      if (lenis) lenis.scrollTo(el, { duration: 1.6, force: true })
      else el.scrollIntoView({ behavior: 'smooth' })
    },
    subscribe(fn) {
      state.current.listeners.add(fn)
      return () => state.current.listeners.delete(fn)
    },
  })
  return api.current
}
