/**
 * Brand identity for SONIC EXPERIENCE.
 *
 * Colours are taken from the official logo artwork: the primary BLUE variant
 * (light sky → brand cyan → royal blue → navy) and the secondary WARM variant
 * (rose pink → crimson → ember → deep brown). The logo is rebuilt as vector
 * geometry in components/Hero/brand/logoGeometry.js.
 *
 * Every colour in the 3D scene and the DOM overlay derives from this object
 * (the DOM reads them as CSS custom properties set by <Hero />).
 */
export const brandConfig = {
  name: 'SONIC EXPERIENCE',
  tagline: 'Feel the Bass. See the Sound.',

  /** which logo colourway drives the scene: 'blue' (primary) or 'warm' */
  variant: 'blue',

  logo: {
    blue: {
      // emblem gradient, top-left → bottom-right (tuned to stay visible on black)
      emblem: ['#9ad9f4', '#3cb4e6', '#1e8fd6', '#2b63c9', '#1a3f8f'],
      wordmark: '#0d2a5e', // navy on light backgrounds
      sub: '#3cb4e6', // "EXPERIENCE"
    },
    warm: {
      emblem: ['#f6a3bb', '#e85f86', '#d43a4a', '#c0391a', '#6e1f0c'],
      wordmark: '#4a1608',
      sub: '#e8668d',
    },
  },

  colors: {
    background: '#030509', // deep blue-black stage
    surface: '#0a0c10', // cabinet black
    accent: '#2aa9e4', // brand cyan (logo, blue variant)
    accentDeep: '#2b63c9', // royal blue (logo, blue variant)
    accentLight: '#9ad9f4', // sky highlight (logo, blue variant)
    warm: '#e0405a', // crimson (logo, warm variant) — secondary rim light
    warmDeep: '#c0391a', // ember (logo, warm variant)
    dust: '#d7f1ff', // cool dust particles
    text: '#f2f5fa',
    textDim: 'rgba(225, 235, 248, 0.6)',
  },

  fonts: {
    // Geometric sans close to the logo's "EXPERIENCE" lettering
    display: "'Jost Variable', 'Jost', 'Futura', 'Century Gothic', system-ui, sans-serif",
  },
}

/** CSS custom properties consumed by Hero.css / FallbackScene. */
export function brandCssVars(colors = brandConfig.colors) {
  const logo = brandConfig.logo[brandConfig.variant]
  return {
    '--se-bg': colors.background,
    '--se-surface': colors.surface,
    '--se-accent': colors.accent,
    '--se-accent-deep': colors.accentDeep,
    '--se-accent-light': colors.accentLight,
    '--se-warm': colors.warm,
    '--se-text': colors.text,
    '--se-text-dim': colors.textDim,
    '--se-logo-sub': logo.sub,
    '--se-font-display': brandConfig.fonts.display,
  }
}
