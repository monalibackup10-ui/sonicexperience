import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { business, siteContent, whatsappLink } from '../../config/siteContent.js'
import { InstagramIcon, PhoneIcon, WhatsAppIcon } from './Icons.jsx'
import { SonicEmblem, SonicWordmark } from '../Hero/brand/SonicLogo.jsx'


/** Fixed top navigation: logo, chapter links, WhatsApp booking. Collapses to a menu on small screens. */
export default function Nav({ scroller, ready }) {
  const [active, setActive] = useState(0)
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const items = siteContent.nav

  useEffect(() => scroller.subscribe(setActive), [scroller])
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => {
    document.documentElement.classList.toggle('se-menu-open', open)
    if (open) scroller.state.current.lenis?.stop()
    else scroller.state.current.lenis?.start()
  }, [open, scroller])

  const go = (id) => (e) => {
    e.preventDefault()
    if (open) {
      setOpen(false)
      // wait until the menu has closed and smooth scrolling has resumed
      requestAnimationFrame(() => requestAnimationFrame(() => scroller.scrollTo(id)))
    } else {
      scroller.scrollTo(id)
    }
  }

  return (
    <motion.header
      className={`se-nav${scrolled ? ' is-scrolled' : ''}${open ? ' is-open' : ''}`}
      initial={{ opacity: 0, y: -12 }}
      animate={ready ? { opacity: 1, y: 0 } : undefined}
      transition={{ duration: 0.8, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      <a href="#home" className="se-nav__logo" onClick={go('home')} aria-label="Sonic Experience — home">
        <SonicEmblem className="se-nav__emblem" reveal instant />
        <SonicWordmark className="se-nav__wordmark" reveal instant />
      </a>

      <nav className="se-nav__links" aria-label="Main">
        {items.slice(1).map((item, i) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            onClick={go(item.id)}
            className={active === i + 1 ? 'is-active' : undefined}
            aria-current={active === i + 1 ? 'true' : undefined}
          >
            {item.label}
          </a>
        ))}
      </nav>

      <a className="se-nav__cta" href={whatsappLink()} target="_blank" rel="noreferrer">
        <WhatsAppIcon width="16" height="16" />
        <span>Book now</span>
      </a>

      <button
        type="button"
        className="se-nav__toggle"
        aria-expanded={open}
        aria-controls="se-mobile-menu"
        aria-label={open ? 'Close menu' : 'Open menu'}
        onClick={() => setOpen((o) => !o)}
      >
        <span />
        <span />
      </button>

      <div id="se-mobile-menu" className="se-nav__sheet" hidden={!open}>
        {items.map((item, i) => (
          <a key={item.id} href={`#${item.id}`} onClick={go(item.id)} className={active === i ? 'is-active' : undefined}>
            <small>{String(i).padStart(2, '0')}</small>
            {item.label}
          </a>
        ))}
        <div className="se-nav__sheet-contact">
          <a href={whatsappLink()} target="_blank" rel="noreferrer">
            <WhatsAppIcon width="18" height="18" /> WhatsApp
          </a>
          <a href={business.phoneHref}>
            <PhoneIcon width="18" height="18" /> Call
          </a>
          <a href={business.instagram.url} target="_blank" rel="noreferrer">
            <InstagramIcon width="18" height="18" /> Instagram
          </a>
        </div>
      </div>
    </motion.header>
  )
}
