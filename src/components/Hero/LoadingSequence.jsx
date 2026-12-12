import { useEffect, useState } from 'react'

/**
 * Opening curtain. Starts as pure darkness and fades away once the first
 * WebGL frames are ready, handing over to the in-scene reveal (silhouettes →
 * light → particles → cones → typography). Never blocks pointer input.
 */
export default function LoadingSequence({ ready, reducedMotion }) {
  const [gone, setGone] = useState(false)
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    if (ready) {
      const t = setTimeout(() => setGone(true), reducedMotion ? 50 : 1400)
      return () => clearTimeout(t)
    }
    const s = setTimeout(() => setSlow(true), 700)
    return () => clearTimeout(s)
  }, [ready, reducedMotion])

  if (gone) return null
  return (
    <div className={`se-curtain${ready ? ' is-ready' : ''}`} aria-hidden="true">
      {slow && !ready && <span className="se-curtain__pulse" />}
    </div>
  )
}
