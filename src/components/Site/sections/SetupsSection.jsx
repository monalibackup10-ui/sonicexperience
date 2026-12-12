import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { siteContent, whatsappLink } from '../../../config/siteContent.js'
import { ArrowIcon, WhatsAppIcon } from '../Icons.jsx'
import { Reveal } from './Reveal.jsx'
import Reels from './Reels.jsx'

/** Native horizontal snap gallery with Prev/Next buttons and arrow keys. */
function Gallery({ photos, title }) {
  const track = useRef(null)
  const [index, setIndex] = useState(0)

  useEffect(() => {
    const el = track.current
    if (!el) return undefined
    el.scrollTo({ left: 0 })
    setIndex(0)
    const onScroll = () => setIndex(Math.round(el.scrollLeft / el.clientWidth))
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => el.removeEventListener('scroll', onScroll)
  }, [photos])

  const go = (i) => {
    const el = track.current
    const next = Math.max(0, Math.min(photos.length - 1, i))
    el.children[next]?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' })
  }

  return (
    <div className="se-gallery">
      <div
        className="se-gallery__track"
        ref={track}
        tabIndex={0}
        role="region"
        aria-label={`${title} photos`}
        data-lenis-prevent
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') go(index + 1)
          if (e.key === 'ArrowLeft') go(index - 1)
        }}
      >
        {photos.map((src, i) => (
          <figure key={src} className="se-gallery__slide">
            <img src={src} alt={`${title} by Sonic Experience — photo ${i + 1}`} loading="lazy" decoding="async" />
          </figure>
        ))}
      </div>
      {photos.length > 1 && (
        <div className="se-gallery__controls">
          <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous photo">
            <ArrowIcon dir="left" />
          </button>
          <span className="se-gallery__dots" aria-hidden="true">
            {photos.map((_, i) => (
              <i key={i} className={i === index ? 'is-active' : undefined} />
            ))}
          </span>
          <button type="button" onClick={() => go(index + 1)} disabled={index === photos.length - 1} aria-label="Next photo">
            <ArrowIcon />
          </button>
        </div>
      )}
    </div>
  )
}

export default function SetupsSection() {
  const c = siteContent.setups
  const [active, setActive] = useState(c.packages[0].id)
  const pkg = c.packages.find((p) => p.id === active)

  return (
    <section id="setups" className="se-band se-band--setups" aria-label="Event setups">
      <div className="se-band__inner">
        <header className="se-band__head">
          <div>
            <Reveal as="p" className="se-eyebrow">{c.eyebrow}</Reveal>
            <Reveal as="h2" className="se-title" delay={0.08}>
              {c.title}
            </Reveal>
          </div>
          <Reveal className="se-tabs" delay={0.14} role="tablist" aria-label="Setup packages">
            {c.packages.map((p) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                id={`tab-${p.id}`}
                aria-selected={active === p.id}
                aria-controls="setup-panel"
                className={active === p.id ? 'is-active' : undefined}
                onClick={() => setActive(p.id)}
              >
                {p.title}
              </button>
            ))}
          </Reveal>
        </header>

        <Reveal className="se-setup" y={40}>
          <AnimatePresence mode="wait">
            <motion.div
              key={pkg.id}
              id="setup-panel"
              role="tabpanel"
              aria-labelledby={`tab-${pkg.id}`}
              className="se-setup__panel"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            >
              <Gallery photos={pkg.photos} title={pkg.title} />
              <div className="se-setup__info">
                <h3>{pkg.title}</h3>
                <ul className="se-checks">
                  {pkg.features.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                <a
                  className="se-button"
                  href={whatsappLink(`Hi Sonic Experience! I'd like to book a ${pkg.title}. Please share details.`)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <WhatsAppIcon /> Book {pkg.title}
                </a>
              </div>
            </motion.div>
          </AnimatePresence>
        </Reveal>

        <Reels />
      </div>
    </section>
  )
}
