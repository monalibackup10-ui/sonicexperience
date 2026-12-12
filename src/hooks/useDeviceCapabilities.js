import { useEffect, useState } from 'react'

function detectWebGL() {
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    if (!gl) return false
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}

function detectTier() {
  const w = window.innerWidth
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const cores = navigator.hardwareConcurrency || 4
  const memory = navigator.deviceMemory || 8
  if (w < 640 || (coarse && w < 900) || cores <= 2 || memory <= 2) return 'low'
  if (w < 1100 || coarse || cores <= 4) return 'medium'
  return 'high'
}

const reducedQuery = '(prefers-reduced-motion: reduce)'

/** Device tier, WebGL support and reduced-motion preference (computed once, reacts to rotation). */
export function useDeviceCapabilities() {
  const [caps, setCaps] = useState(() => ({
    webgl: detectWebGL(),
    tier: detectTier(),
    reducedMotion: window.matchMedia(reducedQuery).matches,
    finePointer: window.matchMedia('(pointer: fine)').matches,
  }))

  useEffect(() => {
    const mq = window.matchMedia(reducedQuery)
    const onMotion = () => setCaps((c) => ({ ...c, reducedMotion: mq.matches }))
    let timer
    const onResize = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        const tier = detectTier()
        setCaps((c) => (c.tier === tier ? c : { ...c, tier }))
      }, 250)
    }
    mq.addEventListener('change', onMotion)
    window.addEventListener('resize', onResize)
    return () => {
      clearTimeout(timer)
      mq.removeEventListener('change', onMotion)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return caps
}
