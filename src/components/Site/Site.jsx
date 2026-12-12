import { Component, Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react'
import { brandCssVars } from '../../config/brandConfig.js'
import { sceneConfig } from '../../config/sceneConfig.js'
import { siteContent } from '../../config/siteContent.js'
import { useCreateBassEngine } from '../../hooks/useBassSimulation.js'
import { useDeviceCapabilities } from '../../hooks/useDeviceCapabilities.js'
import { useMouseParallax } from '../../hooks/useMouseParallax.js'
import { useScrollChapters } from '../../hooks/useScrollChapters.js'
import Hero from '../Hero/Hero.jsx'
import LoadingSequence from '../Hero/LoadingSequence.jsx'
import FallbackScene from '../Hero/FallbackScene.jsx'
import Nav from './Nav.jsx'
import ChapterRail from './ChapterRail.jsx'
import WhatsAppFloat from './WhatsAppFloat.jsx'
import SoundToggle from './SoundToggle.jsx'
import { createBassSynth } from '../../audio/bassSynth.js'
import { MEDIA_SOUND_EVENT } from './sections/Reels.jsx'
import AboutSection from './sections/AboutSection.jsx'
import ServicesSection from './sections/ServicesSection.jsx'
import SetupsSection from './sections/SetupsSection.jsx'
import ReviewsSection from './sections/ReviewsSection.jsx'
import ContactSection from './sections/ContactSection.jsx'
import './Site.css'

// three.js + R3F load in their own chunk so the page shell paints immediately
const HeroCanvas = lazy(() => import('../Hero/HeroCanvas.jsx'))

class SceneBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error) {
    console.warn('[Sonic] 3D scene failed, using CSS fallback.', error)
    this.props.onError?.()
  }
  render() {
    return this.state.failed ? <FallbackScene /> : this.props.children
  }
}

/**
 * SONIC EXPERIENCE website.
 *
 * One fixed WebGL stage sits behind the whole page. Scrolling moves the camera
 * through the sound system chapter by chapter (see getCameraPath), while the
 * content sections scroll over it.
 */
export default function Site() {
  const { webgl, tier, reducedMotion, finePointer } = useDeviceCapabilities()
  const quality = sceneConfig.quality[tier]
  const engine = useCreateBassEngine({ reducedMotion })
  const pointer = useMouseParallax({ enabled: quality.parallax || !finePointer, touch: true })
  const ids = useMemo(() => siteContent.nav.map((n) => n.id), [])
  const scroller = useScrollChapters(ids, { smooth: !reducedMotion })
  const [ready, setReady] = useState(!webgl)
  const [failed, setFailed] = useState(false)
  const style = useMemo(() => brandCssVars(), [])
  // bass synth: follows the same engine as the visuals; quieter below the hero
  const synth = useMemo(
    () => createBassSynth(engine, { getChapter: () => scroller.state.current.chapter ?? 0 }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [engine],
  )
  useEffect(() => () => synth.dispose(), [synth])
  // a video with its sound on silences the bass synth
  useEffect(() => {
    const onMedia = (e) => {
      if (e.detail >= 0 && synth.enabled) synth.disable()
    }
    window.addEventListener(MEDIA_SOUND_EVENT, onMedia)
    return () => window.removeEventListener(MEDIA_SOUND_EVENT, onMedia)
  }, [synth])
  // the brand lockup reveals when the hero subwoofer hits the floor
  const [landed, setLanded] = useState(reducedMotion)
  useEffect(() => {
    if (landed) return undefined
    const off = engine.onEvent((type, strength) => {
      if (type === 'land' && strength > 0.8) setLanded(true)
    })
    // safety net (e.g. the 3D scene failed or the tab was in the background)
    const t = ready ? setTimeout(() => setLanded(true), 9000) : 0
    return () => {
      off()
      clearTimeout(t)
    }
  }, [engine, landed, ready])

  const onReady = useCallback(() => setReady(true), [])
  const onFail = useCallback(() => {
    setFailed(true)
    setReady(true)
  }, [])

  const show3D = webgl && !failed
  const go = scroller.scrollTo

  return (
    <div className="se-site" style={style}>
      <div className="se-stage" aria-hidden="true">
        {show3D ? (
          <SceneBoundary onError={onFail}>
            <Suspense fallback={null}>
              <HeroCanvas
                engine={engine}
                tier={tier}
                quality={quality}
                pointer={pointer}
                scroll={scroller.state}
                reducedMotion={reducedMotion}
                active
                onReady={onReady}
                onContextLost={onFail}
              />
            </Suspense>
          </SceneBoundary>
        ) : (
          <FallbackScene />
        )}
        <div className="se-stage__shade" />
      </div>

      <Nav scroller={scroller} ready={ready} />
      <ChapterRail scroller={scroller} />

      <main className="se-main">
        <Hero
          engine={show3D ? engine : null}
          ready={ready && (landed || !show3D)}
          reducedMotion={reducedMotion}
          onScrollCue={() => go('about')}
        />
        <AboutSection />
        <ServicesSection />
        <SetupsSection />
        <ReviewsSection />
        <ContactSection />
      </main>

      <WhatsAppFloat ready={ready} />
      {show3D && <SoundToggle synth={synth} engine={engine} ready={ready} />}

      {show3D && <LoadingSequence ready={ready} reducedMotion={reducedMotion} />}
    </div>
  )
}
