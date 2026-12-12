import BrandTypography from './BrandTypography.jsx'
import './Hero.css'

/**
 * Opening chapter: the brand lockup over the hero composition of the fixed
 * 3D stage (rendered by <Site />).
 */
export default function Hero({ engine, ready, reducedMotion, onScrollCue }) {
  return (
    <section id="home" className="se-hero" aria-label="Sonic Experience">
      <div className="se-hero__vignette" aria-hidden="true" />
      <BrandTypography engine={engine} ready={ready} reducedMotion={reducedMotion} />
      <button type="button" className={`se-scroll-cue${ready ? ' is-ready' : ''}`} onClick={onScrollCue}>
        <span>Scroll</span>
        <i aria-hidden="true" />
      </button>
    </section>
  )
}
