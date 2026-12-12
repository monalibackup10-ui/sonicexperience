import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { whatsappLink } from '../../config/siteContent.js'
import { WhatsAppIcon } from './Icons.jsx'

/** Floating "chat on WhatsApp" button; visible between the hero and the contact section. */
export default function WhatsAppFloat({ ready }) {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    // hidden on the hero and once the contact section (with its own WhatsApp form) is on screen
    const onScroll = () => {
      const contact = document.getElementById('contact')
      const atContact = contact && contact.getBoundingClientRect().top < window.innerHeight * 0.6
      setShown(window.scrollY > window.innerHeight * 0.4 && !atContact)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return (
    <AnimatePresence>
      {ready && shown && (
        <motion.a
          className="se-wa-float"
          href={whatsappLink()}
          target="_blank"
          rel="noreferrer"
          aria-label="Chat with Sonic Experience on WhatsApp"
          initial={{ opacity: 0, scale: 0.6, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.6, y: 20 }}
          transition={{ type: 'spring', stiffness: 320, damping: 22 }}
        >
          <WhatsAppIcon width="26" height="26" />
          <span>Chat with us</span>
        </motion.a>
      )}
    </AnimatePresence>
  )
}
