import { siteContent } from '../../../config/siteContent.js'
import { Chapter, Reveal } from './Reveal.jsx'

export default function AboutSection() {
  const c = siteContent.about
  return (
    <Chapter id="about" side="left" label="About us">
      <Reveal as="p" className="se-eyebrow">{c.eyebrow}</Reveal>
      <h2 className="se-title se-title--xl">
        <Reveal as="span" className="se-title__line">{c.title[0]}</Reveal>
        <Reveal as="span" className="se-title__line se-title__line--accent" delay={0.12}>
          {c.title[1]}
        </Reveal>
      </h2>
      {c.body.map((p, i) => (
        <Reveal as="p" key={i} className="se-body se-body--tight" delay={0.18 + i * 0.06}>
          {p}
        </Reveal>
      ))}
      <ul className="se-highlights">
        {c.highlights.map((h, i) => (
          <Reveal as="li" key={h.title} delay={0.34 + i * 0.07}>
            <h3>{h.title}</h3>
            <p>{h.text}</p>
          </Reveal>
        ))}
      </ul>
    </Chapter>
  )
}
