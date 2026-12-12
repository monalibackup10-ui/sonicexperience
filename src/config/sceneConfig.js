/**
 * Scene, animation and performance settings for the SONIC EXPERIENCE hero.
 * Everything that controls "feel" lives here so it can be tuned without
 * touching component code.
 */
export const sceneConfig = {
  /* ------------------------------------------------------------------ */
  /* Bass simulation engine                                              */
  /* ------------------------------------------------------------------ */
  bass: {
    bpm: 124,
    /** global multiplier for every bass-driven motion (0 = still, 1 = default) */
    intensity: 1,
    /** cone spring: natural frequency (Hz) and damping ratio */
    coneFrequency: 7.5,
    coneDamping: 0.3,
    /** velocity impulse added to the cone spring on a hit of strength 1 */
    coneImpulse: 9.5,
    /** max cone excursion in driver-radius units (0.06 = 6% of the radius) */
    coneDisplacement: 0.075,
    /** continuous low-frequency breathing of the cones */
    lfoAmount: 0.18,
    /** fast, small mid-frequency vibration */
    midAmount: 0.08,
    /** envelope decay rates (per second) */
    kickDecay: 5.5,
    dropDecay: 1.8,
    impactDecay: 6.5,
    /** how quickly the section intensity eases between song parts (per second) */
    intensityEase: 1.2,
    /** delay between the concentric waves of a heavy drop (seconds) */
    heavyWaveDelays: [0, 0.16, 0.34],
    /** arrangement — the engine loops through these song sections */
    sections: [
      { name: 'groove', bars: [4, 6], intensity: 0.62, pattern: 'four' },
      { name: 'build', bars: [2, 2], intensity: 0.45, pattern: 'build' },
      { name: 'drop', bars: [4, 6], intensity: 1.0, pattern: 'drop' },
      { name: 'breakdown', bars: [2, 3], intensity: 0.3, pattern: 'sparse' },
    ],
  },

  /* ------------------------------------------------------------------ */
  /* Particles                                                           */
  /* ------------------------------------------------------------------ */
  particles: {
    /** reaction strength to kicks and sound waves */
    response: 1,
    /** base point size in px (at 10 units from the camera) */
    size: 2.4,
    /** share of particles that orbit the subwoofer in circular wave paths */
    orbitalShare: 0.2,
  },

  /* ------------------------------------------------------------------ */
  /* Sound waves                                                         */
  /* ------------------------------------------------------------------ */
  waves: {
    /** number of simultaneous wave rings */
    poolSize: 8,
    /** units per second */
    speed: 6.5,
    /** seconds a wave stays alive */
    life: 2.6,
    opacity: 0.2,
    floorOpacity: 0.18,
  },

  /* ------------------------------------------------------------------ */
  /* Camera                                                              */
  /* ------------------------------------------------------------------ */
  camera: {
    /** pointer parallax range (world units) */
    parallax: { x: 1.1, y: 0.55 },
    /** damping (higher = snappier) */
    damping: 2.2,
    /** idle drift kicks in after this many seconds without pointer movement */
    idleDelay: 2.5,
    idleAmplitude: { x: 0.55, y: 0.18 },
    /** bass impulse (world units) */
    impulse: 0.09,
    shake: 0.018,
  },

  /* ------------------------------------------------------------------ */
  /* Intro / opening sequence                                            */
  /* ------------------------------------------------------------------ */
  intro: {
    /** total length of the cinematic opening (seconds) — lighting/particle reveal, camera dolly */
    duration: 3.6,
    /** the wordmark reveals this many seconds after the hero sub has landed */
    typographyDelay: 0.3,
    /** the beat starts once the rig has landed (seconds) */
    beatStart: 3.45,
    /** speaker drop-in choreography (seconds after first frame) */
    drops: {
      /** far flown arrays lower in first */
      bgArrays: 0.15,
      /** main line arrays lower from the rigging */
      arrays: 0.35,
      arraysDuration: 1.7,
      /** background sub stacks: one cabinet after another */
      bgStacks: 0.6,
      bgStackStagger: 0.17,
      /** toed-in support cabinets */
      supports: 1.35,
      supportStagger: 0.16,
      /** the hero subwoofer slams down */
      sub: 2.05,
      subFall: 0.6,
      /** stage lights power on, one fixture after another */
      lights: 2.8,
      lightStagger: 0.07,
    },
  },

  /* ------------------------------------------------------------------ */
  /* Quality tiers                                                       */
  /* ------------------------------------------------------------------ */
  quality: {
    high: {
      particles: 9000,
      foregroundParticles: 900,
      dpr: [1, 1.75],
      driverSegments: 64,
      reflections: true,
      background: true,
      supports: true,
      antialias: true,
      parallax: true,
    },
    medium: {
      particles: 5200,
      foregroundParticles: 450,
      dpr: [1, 1.5],
      driverSegments: 48,
      reflections: true,
      background: true,
      supports: true,
      antialias: true,
      parallax: true,
    },
    low: {
      particles: 2400,
      foregroundParticles: 180,
      dpr: [1, 1.25],
      driverSegments: 32,
      reflections: false,
      background: false,
      supports: false,
      antialias: false,
      parallax: false,
    },
  },
}

/**
 * Responsive composition. Returns camera framing and object placement for the
 * current viewport aspect ratio so the arrangement stays balanced from wide
 * desktop screens down to portrait phones.
 */
export function getLayout(aspect) {
  const floorY = -1.55

  if (aspect >= 1.25) {
    // Desktop / laptop
    return {
      key: 'wide',
      floorY,
      camera: { fov: 34, position: [0, 1.5, 12.5], target: [0, -0.55, 0] },
      sub: { position: [0, floorY + 1.25, 0], scale: 1 },
      lineArrays: [
        { position: [-4.3, 3.7, -1.3], rotationY: 0.32, cabinets: 8, scale: 0.88 },
        { position: [4.3, 3.7, -1.3], rotationY: -0.32, cabinets: 8, scale: 0.88 },
      ],
      supports: [
        { position: [-2.3, floorY, -1.4], rotationY: 0.42, scale: 1 },
        { position: [2.3, floorY, -1.4], rotationY: -0.42, scale: 1 },
      ],
      background: {
        stacks: [
          { position: [-6.2, floorY, -5.5], rotationY: 0.35, count: 3 },
          { position: [6.2, floorY, -5.5], rotationY: -0.35, count: 3 },
        ],
        arrays: [
          { position: [-8.6, 5.6, -11], rotationY: 0.38, cabinets: 9, scale: 1.1 },
          { position: [8.6, 5.6, -11], rotationY: -0.38, cabinets: 9, scale: 1.1 },
        ],
      },
      stage: { trussY: 6.3, trussZ: -3.4, span: 16.5, towers: 8, overhead: [-5.8, -3.5, -1.2, 1.2, 3.5, 5.8], floor: [[-3.4, -3.6], [3.4, -3.6], [-7.3, -7], [7.3, -7]] },
      particleBounds: { center: [0, 1.2, -1.5], half: [9, 4.2, 6.5] },
    }
  }

  if (aspect >= 0.8) {
    // Tablet / square-ish
    return {
      key: 'mid',
      floorY,
      camera: { fov: 44, position: [0, 1.5, 12.5], target: [0, -0.6, 0] },
      sub: { position: [0, floorY + 1.25, 0], scale: 1 },
      lineArrays: [
        { position: [-3.1, 3.9, -0.9], rotationY: 0.26, cabinets: 8, scale: 0.85 },
        { position: [3.1, 3.9, -0.9], rotationY: -0.26, cabinets: 8, scale: 0.85 },
      ],
      supports: [
        { position: [-2.05, floorY, -1.7], rotationY: 0.42, scale: 0.85 },
        { position: [2.05, floorY, -1.7], rotationY: -0.42, scale: 0.85 },
      ],
      background: {
        stacks: [
          { position: [-5.2, floorY, -6], rotationY: 0.35, count: 3 },
          { position: [5.2, floorY, -6], rotationY: -0.35, count: 3 },
        ],
        arrays: [
          { position: [-7, 5.6, -11], rotationY: 0.38, cabinets: 9, scale: 1.1 },
          { position: [7, 5.6, -11], rotationY: -0.38, cabinets: 9, scale: 1.1 },
        ],
      },
      stage: { trussY: 6.6, trussZ: -3.4, span: 12.5, towers: 6.2, overhead: [-4.4, -2.2, 0, 2.2, 4.4], floor: [[-2.9, -3.6], [2.9, -3.6], [-5.6, -7.4], [5.6, -7.4]] },
      particleBounds: { center: [0, 1.2, -1.5], half: [7, 5, 6] },
    }
  }

  // Portrait phones
  return {
    key: 'tall',
    floorY,
    camera: { fov: 50, position: [0, 0.2, 13.2], target: [0, 0.75, 0] },
    sub: { position: [0, floorY + 1.25, 0], scale: 0.95 },
    lineArrays: [
      { position: [-2.35, 6.4, -1.4], rotationY: 0.22, cabinets: 7, scale: 0.76 },
      { position: [2.35, 6.4, -1.4], rotationY: -0.22, cabinets: 7, scale: 0.76 },
    ],
    supports: [],
    background: {
      stacks: [
        { position: [-3.4, floorY, -6], rotationY: 0.3, count: 3 },
        { position: [3.4, floorY, -6], rotationY: -0.3, count: 3 },
      ],
      arrays: [],
    },
    stage: { trussY: 8.8, trussZ: -3.6, span: 8, towers: 0, overhead: [-2.7, -0.9, 0.9, 2.7], floor: [[-1.7, -3.4], [1.7, -3.4]] },
      particleBounds: { center: [0, 1.6, -1.5], half: [4.2, 6.5, 5.5] },
  }
}

/** World-space centre of the main subwoofer cone (origin of waves & particle pushes). */
export function getSubOrigin(layout) {
  const [x, y, z] = layout.sub.position
  const s = layout.sub.scale
  return [x, y + SUB_DIMENSIONS.driverOffsetY * s, z + (SUB_DIMENSIONS.depth / 2 + 0.02) * s]
}

export const SUB_DIMENSIONS = {
  width: 2.5,
  height: 2.5,
  depth: 2.1,
  driverRadius: 1.04,
  driverOffsetY: 0.12,
}

/**
 * Scroll-driven camera path — one keyframe per website chapter, in the same
 * order as siteContent.nav. The subject is framed on the opposite side of the
 * text panel for each chapter.
 */
export function getCameraPath(layout) {
  const [sx, sy, sz] = getSubOrigin(layout)
  const la = layout.lineArrays[0]
  const [ax, ay, az] = la.position
  const hang = la.cabinets * 0.52 * la.scale // approximate array height
  const tall = layout.key === 'tall'
  const baseFov = layout.camera.fov

  if (tall) {
    return [
      { position: layout.camera.position, target: layout.camera.target, fov: baseFov },
      { position: [sx + 1.2, sy - 0.6, sz + 6.2], target: [sx, sy - 1.35, sz], fov: baseFov },
      { position: [ax + 2.8, ay - hang * 0.7, az + 7.5], target: [ax + 0.9, ay - hang * 0.55 - 1.5, az], fov: baseFov },
      { position: [0, -1.05, 12.5], target: [0, 0.2, -3], fov: baseFov + 6 },
      { position: [4.5, 6, 13], target: [0, -2.6, -1], fov: baseFov },
      { position: [0, 2.6, 17], target: [0, 0.6, 0], fov: baseFov },
    ]
  }

  return [
    // 0 — Home: the hero composition
    { position: layout.camera.position, target: layout.camera.target, fov: baseFov },
    // 1 — About (text left): close on the hero cone, sub framed right
    { position: [sx + 1.9, sy + 0.45, sz + 3.9], target: [sx - 1.15, sy - 0.05, sz], fov: baseFov },
    // 2 — Services: side view of the flown line array, framed left
    { position: [ax + 4.4, ay - hang * 0.35, az + 6.2], target: [ax + 1.8, ay - hang * 0.55, az], fov: baseFov },
    // 3 — Event Setups: low, wide stage view up into the beams
    { position: [-2.8, -1.05, 9.5], target: [-1.2, 1.7, -3], fov: baseFov + 8 },
    // 4 — Reviews: high orbit over the whole rig
    { position: [7.5, 5.4, 8.5], target: [-1.6, -0.6, -1], fov: baseFov + 2 },
    // 5 — Contact: pull back to the full stage
    { position: [0, 2.2, 16.5], target: [0, 0.4, 0], fov: baseFov },
  ]
}
