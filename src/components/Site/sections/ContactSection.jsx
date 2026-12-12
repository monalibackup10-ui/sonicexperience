import { useMemo, useState } from 'react'
import { brandConfig } from '../../../config/brandConfig.js'
import { business, siteContent, whatsappLink } from '../../../config/siteContent.js'
import { SonicEmblem, SonicWordmark } from '../../Hero/brand/SonicLogo.jsx'
import { InstagramIcon, PhoneIcon, PinIcon, WhatsAppIcon } from '../Icons.jsx'
import { Reveal } from './Reveal.jsx'

const formatDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })

/** Enquiry form → composes a WhatsApp message (the page has no server to post to). */
function EnquiryForm() {
  const types = siteContent.contact.eventTypes
  const [form, setForm] = useState({ name: '', event: types[0], date: '', venue: '', details: '' })
  const [touched, setTouched] = useState(false)
  const valid = form.name.trim().length > 1

  const href = useMemo(() => {
    const lines = [
      `Hi Sonic Experience! I'd like to enquire about an event.`,
      `Name: ${form.name.trim()}`,
      `Event: ${form.event}`,
      form.date && `Date: ${formatDate(form.date)}`,
      form.venue.trim() && `Venue: ${form.venue.trim()}`,
      form.details.trim() && `Details: ${form.details.trim()}`,
    ].filter(Boolean)
    return whatsappLink(lines.join('\n'))
  }, [form])

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  return (
    <form className="se-form" onSubmit={(e) => e.preventDefault()} noValidate>
      <h3>Plan your event</h3>
      <label>
        <span>Your name</span>
        <input
          id="enq-name"
          value={form.name}
          onChange={set('name')}
          autoComplete="name"
          aria-invalid={touched && !valid}
          aria-describedby="enq-name-err"
        />
        {touched && !valid && (
          <em id="enq-name-err" className="se-form__error">
            Please enter your name.
          </em>
        )}
      </label>
      <div className="se-form__row">
        <label>
          <span>Function</span>
          <select id="enq-event" value={form.event} onChange={set('event')}>
            {types.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          <span>Date</span>
          <input id="enq-date" type="date" value={form.date} onChange={set('date')} />
        </label>
      </div>
      <label>
        <span>Venue / area</span>
        <input id="enq-venue" value={form.venue} onChange={set('venue')} placeholder="e.g. Civil Lines, Nagpur" />
      </label>
      <label>
        <span>Tell us more (optional)</span>
        <textarea id="enq-details" rows="3" value={form.details} onChange={set('details')} placeholder="Guests, services you need, timings…" />
      </label>
      <a
        className="se-button se-button--wa"
        href={href}
        target="_blank"
        rel="noreferrer"
        onClick={(e) => {
          setTouched(true)
          if (!valid) e.preventDefault()
        }}
      >
        <WhatsAppIcon /> Send enquiry on WhatsApp
      </a>
      <p className="se-form__note">Opens WhatsApp with your details filled in — just press send.</p>
    </form>
  )
}

export default function ContactSection() {
  const c = siteContent.contact
  const ig = business.instagram
  return (
    <section id="contact" className="se-band se-band--contact" aria-label="Contact">
      <div className="se-band__inner se-contact">
        <div className="se-contact__info">
          <Reveal className="se-contact__emblem">
            <SonicEmblem reveal instant />
          </Reveal>
          <Reveal as="p" className="se-eyebrow" delay={0.05}>
            {c.eyebrow}
          </Reveal>
          <Reveal as="h2" className="se-title se-title--xl" delay={0.1}>
            {c.title}
          </Reveal>
          <Reveal as="p" className="se-body" delay={0.16}>
            {c.body}
          </Reveal>

          <Reveal as="ul" className="se-contact__list" delay={0.22}>
            <li>
              <WhatsAppIcon />
              <div>
                <small>WhatsApp</small>
                <a href={whatsappLink()} target="_blank" rel="noreferrer">
                  {business.whatsappDisplay}
                </a>
              </div>
            </li>
            <li>
              <PhoneIcon />
              <div>
                <small>Call</small>
                <a href={business.phoneHref}>{business.phoneDisplay}</a>
              </div>
            </li>
            <li>
              <PinIcon />
              <div>
                <small>Visit</small>
                <a href={business.mapsUrl} target="_blank" rel="noreferrer">
                  {business.address.map((l) => (
                    <span key={l}>{l} </span>
                  ))}
                </a>
              </div>
            </li>
            <li>
              <InstagramIcon />
              <div>
                <small>Instagram</small>
                <a href={ig.url} target="_blank" rel="noreferrer">
                  {ig.handle}
                </a>
              </div>
            </li>
          </Reveal>
          <Reveal as="p" className="se-contact__owner" delay={0.28}>
            Owner: <strong>{business.owner}</strong>
          </Reveal>
        </div>

        <Reveal className="se-contact__form" delay={0.12} y={40}>
          <EnquiryForm />
        </Reveal>
      </div>

      <footer className="se-footer">
        <span className="se-footer__brand">
          <SonicWordmark reveal instant className="se-footer__wordmark" />
          <span>Experience</span>
        </span>
        <span>
          {business.address.join(' ')} · {business.phoneDisplay}
        </span>
        <span>Owner: {business.owner}</span>
        <span>
          © {new Date().getFullYear()} {brandConfig.name}. All rights reserved.
        </span>
      </footer>
    </section>
  )
}
