import { siteContent, whatsappLink } from '../../../config/siteContent.js'
import { WhatsAppIcon } from '../Icons.jsx'
import { Reveal } from './Reveal.jsx'

export default function ServicesSection() {
  const c = siteContent.services
  return (
    <section id="services" className="se-band" aria-label="Services">
      <div className="se-band__inner">
        <header className="se-band__head">
          <div>
            <Reveal as="p" className="se-eyebrow">{c.eyebrow}</Reveal>
            <Reveal as="h2" className="se-title" delay={0.08}>
              {c.title}
            </Reveal>
          </div>
          <Reveal as="p" className="se-body" delay={0.14}>
            {c.body}
          </Reveal>
        </header>

        <ul className="se-services">
          {c.items.map((s, i) => (
            <Reveal as="li" key={s.id} className="se-service" delay={0.06 * (i % 3)} y={40}>
              <div className={`se-service__media${s.photo ? ' is-photo' : ''}`}>
                <img src={s.image} alt={s.title} loading="lazy" decoding="async" />
              </div>
              <div className="se-service__body">
                <h3>{s.title}</h3>
                <p className="se-service__lead">{s.lead}</p>
                <p>{s.text}</p>
                <a
                  className="se-link"
                  href={whatsappLink(`Hi Sonic Experience! I'd like to enquire about ${s.title} for my event.`)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <WhatsAppIcon width="16" height="16" /> Enquire
                </a>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}
