import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { MEDIA_SOUND_EVENT } from './sections/Reels.jsx'

/**
 * Sound on/off pill (bottom-left). Browsers block audio until the visitor
 * interacts, so sound starts off; the equaliser bars bounce with the bass.
 */
export default function SoundToggle({ synth, engine, ready }) {
  const [on, setOn] = useState(false)
  const [hint, setHint] = useState(true)
  const [compact, setCompact] = useState(false)
  const root = useRef(null)

  useEffect(() => synth.onChange(setOn), [synth])
  // past the hero it shrinks to an icon so it never covers reading content
  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > window.innerHeight * 0.5)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => {
    const t = setTimeout(() => setHint(false), 9000)
    return () => clearTimeout(t)
  }, [])
  useEffect(() => {
    if (!engine || !root.current) return undefined
    const el = root.current
    let last = -1
    return engine.subscribe((e) => {
      const v = Math.round(Math.min(1, e.kick * 0.9 + e.energy * 0.3) * 20) / 20
      if (v !== last) {
        el.style.setProperty('--se-eq', v)
        last = v
      }
    })
  }, [engine])

  return (
    <AnimatePresence>
      {ready && (
        <motion.button
          ref={root}
          type="button"
          className={`se-sound${on ? ' is-on' : ''}${compact ? ' is-compact' : ''}`}
          aria-pressed={on}
          aria-label={on ? 'Turn sound off' : 'Turn sound on'}
          onClick={() => {
            setHint(false)
            // turning the beat on mutes any video that has its sound on
            if (!synth.enabled) window.dispatchEvent(new CustomEvent(MEDIA_SOUND_EVENT, { detail: -1 }))
            synth.toggle()
          }}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 2.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="se-sound__eq" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="se-sound__label">{on ? 'Sound on' : hint ? 'Turn sound on' : 'Sound off'}</span>
        </motion.button>
      )}
    </AnimatePresence>
  )
}
