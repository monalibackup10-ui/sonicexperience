import { useId, useMemo } from 'react'
import { motion } from 'framer-motion'
import { brandConfig } from '../../../config/brandConfig.js'
import {
  EMBLEM_STROKE,
  WORDMARK_PATHS,
  WORDMARK_STROKE,
  WORDMARK_VIEWBOX,
  emblemStripePaths,
} from './logoGeometry.js'

const ease = [0.22, 1, 0.36, 1]

/** The circular wave emblem. Stripes "draw" in from left to right on reveal. */
export function SonicEmblem({ reveal, delay = 0, instant = false, className }) {
  const id = useId().replace(/:/g, '')
  const colors = brandConfig.logo[brandConfig.variant].emblem
  const stripes = useMemo(() => emblemStripePaths(), [])

  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id={`g${id}`} gradientUnits="userSpaceOnUse" x1="18" y1="6" x2="80" y2="96">
          {colors.map((c, i) => (
            <stop key={c} offset={i / (colors.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
        <clipPath id={`c${id}`}>
          <circle cx="50" cy="50" r="48" />
        </clipPath>
      </defs>
      <g
        clipPath={`url(#c${id})`}
        fill="none"
        stroke={`url(#g${id})`}
        strokeWidth={EMBLEM_STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {stripes.map((d, i) => (
          <motion.path
            key={i}
            d={d}
            initial={instant ? false : { pathLength: 0, opacity: 0 }}
            animate={reveal ? { pathLength: 1, opacity: 1 } : undefined}
            transition={{ duration: 0.9, delay: delay + i * 0.035, ease }}
          />
        ))}
      </g>
    </svg>
  )
}

/** The rounded monoline "sonic" wordmark, drawn letter by letter. */
export function SonicWordmark({ reveal, delay = 0, instant = false, className }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg className={className} viewBox={WORDMARK_VIEWBOX} role="img" aria-label="Sonic">
      <defs>
        <linearGradient id={`w${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.55" stopColor="#dfe6f0" />
          <stop offset="1" stopColor="#97a4b8" />
        </linearGradient>
      </defs>
      <g
        fill="none"
        stroke={`url(#w${id})`}
        strokeWidth={WORDMARK_STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {WORDMARK_PATHS.map((d, i) => (
          <motion.path
            key={i}
            d={d}
            initial={instant ? false : { pathLength: 0, opacity: 0 }}
            animate={reveal ? { pathLength: 1, opacity: 1 } : undefined}
            transition={{
              pathLength: { duration: 0.85, delay: delay + i * 0.08, ease },
              opacity: { duration: 0.2, delay: delay + i * 0.08 },
            }}
          />
        ))}
      </g>
    </svg>
  )
}
