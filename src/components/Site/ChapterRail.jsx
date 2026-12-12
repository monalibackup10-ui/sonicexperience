import { useEffect, useState } from 'react'
import { siteContent } from '../../config/siteContent.js'

/** Vertical chapter indicator on the right edge (desktop). Click to jump. */
export default function ChapterRail({ scroller }) {
  const [active, setActive] = useState(0)
  useEffect(() => scroller.subscribe(setActive), [scroller])
  const items = siteContent.nav

  return (
    <nav className="se-rail" aria-label="Chapters">
      {items.map((item, i) => (
        <button
          key={item.id}
          type="button"
          className={active === i ? 'is-active' : undefined}
          onClick={() => scroller.scrollTo(item.id)}
          aria-label={`Go to ${item.label}`}
          aria-current={active === i ? 'true' : undefined}
        >
          <span className="se-rail__num">{String(i).padStart(2, '0')}</span>
          <span className="se-rail__bar" />
        </button>
      ))}
    </nav>
  )
}
