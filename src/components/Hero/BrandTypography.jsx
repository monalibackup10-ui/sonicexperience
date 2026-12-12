import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { brandConfig } from '../../config/brandConfig.js'
import { sceneConfig } from '../../config/sceneConfig.js'
import { SonicEmblem, SonicWordmark } from './brand/SonicLogo.jsx'

const SUB = 'EXPERIENCE'

/**
 * The brand lockup — emblem, "sonic" wordmark and spaced "EXPERIENCE" —
 * rebuilt from the official logo. It reveals with the opening sequence and a
 * soft halo behind it breathes with the simulated bass (a CSS variable set
 * from the engine; no React re-renders).
 */
export default function BrandTypography({ engine, ready, reducedMotion }) {
  const root = useRef(null)
  const delay = reducedMotion ? 0 : sceneConfig.intro.typographyDelay
  const instant = reducedMotion

  useEffect(() => {
    if (!engine || !root.current) return undefined
    const el = root.current
    let last = -1
    return engine.subscribe((e) => {
      const v = Math.round(Math.min(1, e.kick * 0.8 + e.drop * 0.3) * e.gain * 100) / 100
      if (v !== last) {
        el.style.setProperty('--se-bass', v)
        last = v
      }
    })
  }, [engine])

  return (
    <div className="se-brand" ref={root}>
      <h1 className="se-brand__title">
        <span className="se-visually-hidden">{brandConfig.name}</span>
        <span className="se-brand__glow" aria-hidden="true" />
        <motion.span
          className="se-brand__emblem-wrap"
          aria-hidden="true"
          initial={instant ? false : { opacity: 0, scale: 0.9 }}
          animate={ready ? { opacity: 1, scale: 1 } : undefined}
          transition={{ duration: 1, delay, ease: [0.22, 1, 0.36, 1] }}
        >
          <SonicEmblem className="se-brand__emblem" reveal={ready} delay={delay} instant={instant} />
        </motion.span>
        <span aria-hidden="true" className="se-brand__wordmark-wrap">
          <SonicWordmark className="se-brand__wordmark" reveal={ready} delay={delay + 0.25} instant={instant} />
        </span>
        <span className="se-brand__sub" aria-hidden="true">
          {SUB.split('').map((ch, i) => (
            <motion.span
              key={i}
              className="se-brand__sub-char"
              initial={instant ? false : { opacity: 0, y: 8, filter: 'blur(6px)' }}
              animate={ready ? { opacity: 1, y: 0, filter: 'blur(0px)' } : undefined}
              transition={{ duration: 0.7, delay: delay + 0.75 + i * 0.045, ease: [0.22, 1, 0.36, 1] }}
            >
              {ch}
            </motion.span>
          ))}
        </span>
      </h1>
    </div>
  )
}
