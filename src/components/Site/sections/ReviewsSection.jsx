import { siteContent } from '../../../config/siteContent.js'
import { StarIcon } from '../Icons.jsx'
import { Reveal } from './Reveal.jsx'

const initials = (name) =>
  name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

export default function ReviewsSection() {
  const c = siteContent.reviews
  return (
    <section id="reviews" className="se-band se-band--reviews" aria-label="Customer testimonials">
      <div className="se-band__inner">
        <header className="se-band__head">
          <div>
            <Reveal as="p" className="se-eyebrow">{c.eyebrow}</Reveal>
            <Reveal as="h2" className="se-title" delay={0.08}>
              {c.title}
            </Reveal>
          </div>
          <Reveal as="p" className="se-reviews__source" delay={0.14}>
            <span className="se-stars" aria-hidden="true">
              {Array.from({ length: 5 }, (_, i) => (
                <StarIcon key={i} width="16" height="16" />
              ))}
            </span>
            5-star {c.source}
          </Reveal>
        </header>

        <ul className="se-reviews">
          {c.items.map((r, i) => (
            <Reveal as="li" key={r.name} className="se-review" delay={0.08 * (i % 2)} y={36}>
              <figure>
                <span className="se-stars" role="img" aria-label="Rated 5 out of 5">
                  {Array.from({ length: 5 }, (_, k) => (
                    <StarIcon key={k} width="16" height="16" />
                  ))}
                </span>
                <blockquote>“{r.text}”</blockquote>
                <figcaption>
                  <span className="se-review__avatar" aria-hidden="true">
                    {initials(r.name)}
                  </span>
                  <span>
                    <strong>{r.name}</strong>
                    <small>
                      {r.event} · {c.source.replace(/s$/, '')}
                    </small>
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  )
}
