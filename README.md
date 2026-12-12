# SONIC EXPERIENCE — Immersive 3D Website

Scroll-driven, bass-reactive 3D website built with React, Vite, Three.js, React Three Fiber, drei, Framer Motion and Lenis.

One fixed WebGL stage sits behind the whole page. As visitors scroll, the camera travels through the sound system chapter by chapter (Home → About → Services → Event Setups → Reviews → Contact) while the content sections scroll over it.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

## Where to tune things

| File | Controls |
| --- | --- |
| `src/config/siteContent.js` | **All website content**: business details (owner, phone, **WhatsApp number**, address, Maps, Instagram), About Us, services, event setup packages, Google reviews, contact form options |
| `src/config/brandConfig.js` | Brand colours (from the logo: blue primary, warm secondary), logo colourway (`variant`), font |
| `src/config/sceneConfig.js` | Bass engine (BPM, cone travel, impulse, decay, song sections), particles, waves, camera, intro timing, quality tiers, responsive layouts, scroll camera path (`getCameraPath`) |
| `sceneConfig.intro.drops` | Opening choreography: when each speaker drops / lowers in, when the hero sub lands, when the stage lights power on, when the beat starts |
| `src/audio/bassSynth.js` | The Web Audio bass synth (kick, sub-bass, hats, claps, riser, drop boom, landing thuds) |
| `src/components/Hero/brand/logoGeometry.js` | Vector rebuild of the logo (emblem stripes + "sonic" wordmark) |

## Architecture

- `components/Site/` — page shell (`Site.jsx`), `Nav`, `ChapterRail`, the floating `WhatsAppFloat` button and the content `sections/` (About, Services, Setups, Reviews, Contact). The contact form has no backend: it opens WhatsApp with the enquiry pre-filled.
- `public/media/` — service images and event photos.
- `hooks/useScrollChapters.js` — Lenis smooth scroll plus a scroll → chapter mapping kept in a ref (the camera follows it without React re-renders).

- `hooks/useBassSimulation.js` — framework-free bass engine (step sequencer → damped cone spring, kick/drop/impact envelopes, wave ring buffer). Delta-time based; read inside `useFrame`, never triggers React renders.
- `components/Hero/speakerKit.js` — procedural geometry and materials, built once per quality tier. Static cabinet parts are merged per material; only surrounds, cones and dust caps are separate animated meshes.
- `SpeakerCone`, `Cabinet`, `LineArray`, `Subwoofer`, `SpeakerSystem` — the rig.
- `ParticleField` (GPU `THREE.Points` shader; dust swirls around the cursor ray, a soft light follows the cursor), `SoundWaves` (shader rings), `Lighting`, `Atmosphere`, `CameraController`.
- `DropIn` (opening drop / rigging-lower animation, reports landings), `LandingDust` (floor dust bursts), `StageRig` (truss + moving-head disco lights whose show follows the song sections).
- `audio/bassSynth.js` + `Site/SoundToggle` — synthesised bass track driven by the same engine events as the visuals (sound starts off; browsers require a click).
- `BrandTypography` + `brand/SonicLogo` — DOM logo lockup with draw-on reveal; its halo follows the bass through a CSS variable.
- `LoadingSequence` (opening curtain), `FallbackScene` (CSS-only scene when WebGL is missing or lost).

Performance: device tiers (particle count, pixel ratio, reflections, background rig), `PerformanceMonitor` lowers DPR and turns off reflections when frames drop, rendering pauses off-screen, and three.js loads in a lazy chunk. `prefers-reduced-motion` skips the intro and turns down or removes motion and camera impulses.

## Deploying to GitHub Pages

`.github/workflows/deploy.yml` builds the site and publishes `dist/` on every push to `main`.
One-time setup: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
