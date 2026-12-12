import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { siteContent } from '../../../config/siteContent.js'
import { ArrowIcon } from '../Icons.jsx'
import { Reveal } from './Reveal.jsx'

/** Fired when a reel is unmuted, so other reels and the bass synth go quiet. */
export const MEDIA_SOUND_EVENT = 'se-media-sound'

function SoundIcon({ on }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
      {on ? (
        <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      ) : (
        <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      )}
    </svg>
  )
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M8 5.5v13l11-6.5z" fill="currentColor" />
    </svg>
  )
}

/** One vertical clip: muted autoplay while on screen, tap to hear it. */
function Reel({ item, index }) {
  const video = useRef(null)
  const reduce = useReducedMotion()
  const [muted, setMuted] = useState(true)
  const [playing, setPlaying] = useState(false)

  // play only while visible (saves battery and data)
  useEffect(() => {
    const el = video.current
    if (!el || reduce) return undefined
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) el.play().catch(() => {})
        else el.pause()
      },
      { threshold: 0.45 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [reduce])

  // another reel took the sound
  useEffect(() => {
    const onOther = (e) => {
      if (e.detail !== index && video.current) {
        video.current.muted = true
        setMuted(true)
      }
    }
    window.addEventListener(MEDIA_SOUND_EVENT, onOther)
    return () => window.removeEventListener(MEDIA_SOUND_EVENT, onOther)
  }, [index])

  const toggleSound = () => {
    const el = video.current
    if (!el) return
    const next = !el.muted
    el.muted = next
    setMuted(next)
    if (!next) {
      window.dispatchEvent(new CustomEvent(MEDIA_SOUND_EVENT, { detail: index }))
      el.play().catch(() => {})
    }
  }

  return (
    <li className="se-reel">
      <video
        ref={video}
        src={item.src}
        poster={item.poster}
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={`${item.caption} — Sonic Experience event setup video`}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onClick={() => {
          const el = video.current
          if (el.paused) el.play().catch(() => {})
          else toggleSound()
        }}
      />
      {!playing && (
        <button type="button" className="se-reel__play" onClick={() => video.current?.play()} aria-label={`Play: ${item.caption}`}>
          <PlayIcon />
        </button>
      )}
      <div className="se-reel__bar">
        <span>{item.caption}</span>
        <button type="button" onClick={toggleSound} aria-pressed={!muted} aria-label={muted ? 'Turn video sound on' : 'Mute video'}>
          <SoundIcon on={!muted} />
        </button>
      </div>
    </li>
  )
}

/** Row of vertical event videos; scrolls sideways (snap) when they don't all fit. */
export default function Reels() {
  const c = siteContent.reels
  const track = useRef(null)
  const [edges, setEdges] = useState({ start: true, end: false, overflow: false })

  useEffect(() => {
    const el = track.current
    if (!el) return undefined
    const update = () =>
      setEdges({
        start: el.scrollLeft < 8,
        end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8,
        overflow: el.scrollWidth > el.clientWidth + 8,
      })
    update()
    el.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      el.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  const step = (dir) => {
    const el = track.current
    const card = el?.firstElementChild
    if (!card) return
    el.scrollBy({ left: dir * (card.getBoundingClientRect().width + 16), behavior: 'smooth' })
  }

  return (
    <div className="se-reels">
      <div className="se-reels__head">
        <div>
          <Reveal as="p" className="se-eyebrow">{c.eyebrow}</Reveal>
          <Reveal as="h3" className="se-reels__title" delay={0.06}>
            {c.title}
          </Reveal>
        </div>
        {edges.overflow && (
          <div className="se-reels__nav">
            <button type="button" onClick={() => step(-1)} disabled={edges.start} aria-label="Previous videos">
              <ArrowIcon dir="left" />
            </button>
            <button type="button" onClick={() => step(1)} disabled={edges.end} aria-label="More videos">
              <ArrowIcon />
            </button>
          </div>
        )}
      </div>
      <Reveal
        as="ul"
        className="se-reels__track"
        ref={track}
        data-lenis-prevent
        tabIndex={0}
        aria-label="Event setup videos"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') step(1)
          if (e.key === 'ArrowLeft') step(-1)
        }}
        y={40}
      >
        {c.items.map((item, i) => (
          <Reel key={item.src} item={item} index={i} />
        ))}
      </Reveal>
    </div>
  )
}
