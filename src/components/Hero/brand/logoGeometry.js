/**
 * Vector reconstruction of the SONIC EXPERIENCE logo.
 *
 *  - Emblem: a circle filled with horizontal "sound" stripes. Upper stripes are
 *    almost flat with soft S-shaped steps; the steps grow into full waves toward
 *    the bottom, mirroring energy building up — exactly like the brand mark.
 *  - Wordmark: the rounded, monoline "sonic" lettering, drawn as stroked paths.
 *
 * Shared by the DOM lockup (<SonicLogo />) and the 3D scene (dust-cap print).
 */

const ROWS = 14
const PERIOD = 27

function smoothstep(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** smoothed saw: slow rise, S-shaped fall — the logo's characteristic step */
function stepWave(u) {
  const p = u - Math.floor(u)
  const w = 0.22
  return p < 1 - w ? p / (1 - w) : 1 - smoothstep(1 - w, 1, p)
}

/** Path data for each emblem stripe in a 100×100 viewBox. */
export function emblemStripePaths() {
  const paths = []
  for (let i = 0; i < ROWS; i++) {
    const t = i / (ROWS - 1)
    const y0 = 3.8 + i * 7.1
    const amp = 2.4 + Math.pow(t, 0.85) * 7.2
    const phase = 0.55 - i * 0.07
    let d = ''
    for (let x = -2; x <= 102; x += 1) {
      const u = x / PERIOD - phase
      const saw = stepWave(u) - 0.5
      const sine = Math.sin(u * Math.PI * 2) * 0.5
      const shape = saw * (1 - t * 0.7) + sine * t * 0.7
      const y = y0 - shape * amp
      d += `${x === -2 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(2)}`
    }
    paths.push(d)
  }
  return paths
}

export const EMBLEM_STROKE = 4.5

/** Rounded monoline "sonic" — centre-line paths in a 486×100 viewBox. */
export const WORDMARK_VIEWBOX = '0 0 486 100'
export const WORDMARK_STROKE = 21
export const WORDMARK_PATHS = (() => {
  const s = (x) =>
    `M${x + 80} 11H${x + 18}A18 18 0 0 0 ${x} 29V32A18 18 0 0 0 ${x + 18} 50H${x + 62}A18 18 0 0 1 ${x + 80} 68V71A18 18 0 0 1 ${x + 62} 89H${x}`
  const o = (x) =>
    `M${x + 18} 11H${x + 62}A18 18 0 0 1 ${x + 80} 29V71A18 18 0 0 1 ${x + 62} 89H${x + 18}A18 18 0 0 1 ${x} 71V29A18 18 0 0 1 ${x + 18} 11Z`
  const n = (x) => `M${x} 89V29A18 18 0 0 1 ${x + 18} 11H${x + 62}A18 18 0 0 1 ${x + 80} 29V89`
  const i = (x) => `M${x} 11V89`
  const c = (x) =>
    `M${x + 80} 25A14 14 0 0 0 ${x + 66} 11H${x + 18}A18 18 0 0 0 ${x} 29V71A18 18 0 0 0 ${x + 18} 89H${x + 66}A14 14 0 0 0 ${x + 80} 75`
  return [s(11), o(127), n(243), i(359), c(395)]
})()

/** Stand-alone SVG markup of the emblem (used as a texture in the 3D scene). */
export function emblemSvgString(colors, size = 512) {
  const stops = colors
    .map((c, i) => `<stop offset="${(i / (colors.length - 1)).toFixed(3)}" stop-color="${c}"/>`)
    .join('')
  const stripes = emblemStripePaths()
    .map((d) => `<path d="${d}"/>`)
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
<defs>
<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="18" y1="6" x2="80" y2="96">${stops}</linearGradient>
<clipPath id="c"><circle cx="50" cy="50" r="48"/></clipPath>
</defs>
<g clip-path="url(#c)" fill="none" stroke="url(#g)" stroke-width="${EMBLEM_STROKE}" stroke-linecap="round" stroke-linejoin="round">${stripes}</g>
</svg>`
}
