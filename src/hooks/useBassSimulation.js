import { createContext, useContext, useMemo } from 'react'
import { sceneConfig } from '../config/sceneConfig.js'

/**
 * Simulated bass engine — no audio required.
 *
 * A tiny step sequencer plays through song sections (groove → build → drop →
 * breakdown). Every hit drives a damped spring (the cone), a set of decaying
 * envelopes (kick / drop / impact) and a ring buffer of sound-wave pulses.
 * Everything is integrated with frame delta time, so behaviour is identical at
 * 30, 60 or 144 fps. Visual components READ the engine inside useFrame and
 * never cause React re-renders.
 */

export const WAVE_SLOTS = 6
/** simultaneous speaker landings tracked for the dust-burst shader */
export const LAND_SLOTS = 4

const TAU = Math.PI * 2
const smoothstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Small deterministic PRNG so patterns are "random but controlled".
function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createBassEngine(options = {}) {
  const cfg = { ...sceneConfig.bass, ...options.bass }
  const introDuration = options.introDuration ?? sceneConfig.intro.duration
  const reducedMotion = !!options.reducedMotion
  /** seconds after start when the beat kicks in (after the rig has landed) */
  const beatStart = reducedMotion ? 0.3 : options.beatStart ?? sceneConfig.intro.beatStart
  const rand = mulberry32(options.seed ?? 1337)

  const engine = {
    cfg,
    reducedMotion,
    /** seconds since the engine started running */
    time: 0,
    /** 0 → 1 cinematic intro progress */
    intro: reducedMotion ? 1 : 0,
    running: false,

    // ---- public outputs (read these) ---------------------------------
    /** normalised cone excursion, roughly −1…1 (multiply by coneDisplacement) */
    cone: 0,
    /** slow breathing component, −1…1 */
    low: 0,
    /** fast vibration component, −1…1 */
    mid: 0,
    /** short kick envelope 0…1+ */
    kick: 0,
    /** long heavy-drop envelope 0…1 */
    drop: 0,
    /** camera impulse envelope 0…1 */
    impact: 0,
    /** heavy landing shock (camera shake) 0…1 */
    shock: 0,
    /** overall energy for lighting 0…1 */
    energy: 0,
    /** smoothed section intensity 0…1 */
    intensity: 0.4,
    /** master gain (ramps up during the intro) */
    gain: reducedMotion ? 1 : 0,
    section: cfg.sections[0].name,
    /** sequencer position (valid once the beat runs) */
    bar: 0,
    barInSection: 0,
    sectionBars: 4,
    stepInBar: 0,
    beatStart,
    /** true once the sequencer is playing */
    playing: false,

    /** landing ring buffer (speaker drops): time, position + footprint radius, strength */
    landTimes: new Float32Array(LAND_SLOTS).fill(-100),
    landPos: new Float32Array(LAND_SLOTS * 4),
    landStrengths: new Float32Array(LAND_SLOTS),
    landCount: 0,

    /** wave ring buffer for shaders: start time and strength of the last pulses */
    waveTimes: new Float32Array(WAVE_SLOTS).fill(-100),
    waveStrengths: new Float32Array(WAVE_SLOTS),
    waveHeavy: new Uint8Array(WAVE_SLOTS),
    /** increments every time a new wave pulse is emitted */
    waveCount: 0,

    // ---- internals --------------------------------------------------
    _vel: 0,
    _x: 0,
    _step: -1,
    _sectionIndex: 0,
    _sectionBars: 4,
    _sectionStartBar: 0,
    _targetIntensity: cfg.sections[0].intensity,
    _scheduled: [],
    _listeners: new Set(),
    _events: new Set(),
  }

  /** discrete musical events for the audio synth: ('hit'|'step'|'section'|'land', ...args) */
  function emit(type, a, b, c, d) {
    if (engine._events.size) engine._events.forEach((fn) => fn(type, a, b, c, d))
  }

  const motionScale = reducedMotion ? 0.35 : 1

  function emitWave(strength, heavy) {
    const slot = engine.waveCount % WAVE_SLOTS
    engine.waveTimes[slot] = engine.time
    engine.waveStrengths[slot] = strength
    engine.waveHeavy[slot] = heavy ? 1 : 0
    engine.waveCount++
  }

  function hit(strength, heavy = false) {
    const s = strength * cfg.intensity
    engine._vel += s * cfg.coneImpulse
    engine.kick = Math.max(engine.kick, s)
    engine.impact = Math.max(engine.impact, heavy ? 1 : s * 0.45)
    if (heavy) {
      engine.drop = 1
      cfg.heavyWaveDelays.forEach((d, i) => {
        engine._scheduled.push({ at: engine.time + d, strength: s * (1 - i * 0.18), heavy: true })
      })
    } else if (s > 0.42) {
      emitWave(s, false)
    }
    emit('hit', s, heavy, engine.section)
  }

  function enterSection(index, bar) {
    const sec = cfg.sections[index % cfg.sections.length]
    engine._sectionIndex = index % cfg.sections.length
    engine._sectionStartBar = bar
    const [minBars, maxBars] = sec.bars
    engine._sectionBars = minBars + Math.floor(rand() * (maxBars - minBars + 1))
    engine._targetIntensity = sec.intensity
    engine.section = sec.name
    engine.sectionBars = engine._sectionBars
    if (engine.playing) emit('section', sec.name, engine._sectionBars)
  }

  // Pattern generators — return [strength, heavy] or null for each 16th step.
  const patterns = {
    four(stepInBar) {
      if (stepInBar % 4 === 0) return [0.55 + rand() * 0.15, false]
      if (stepInBar === 14 && rand() < 0.28) return [0.3, false]
      return null
    },
    build(stepInBar, barInSection, bars) {
      const p = (barInSection * 16 + stepInBar) / (bars * 16)
      // pre-drop silence on the last beat of the build
      if (barInSection === bars - 1 && stepInBar >= 12) return null
      const every = p < 0.5 ? 4 : p < 0.8 ? 2 : 1
      if (stepInBar % every === 0) return [0.22 + 0.38 * p, false]
      return null
    },
    drop(stepInBar, barInSection) {
      if (stepInBar === 0 && barInSection % 4 === 0) return [1.15, true]
      if (stepInBar % 4 === 0) return [0.82 + rand() * 0.16, false]
      if (stepInBar % 8 === 6 && rand() < 0.35) return [0.45, false]
      return null
    },
    sparse(stepInBar, barInSection) {
      if (stepInBar === 0 && barInSection % 2 === 0) return [0.42, false]
      if (stepInBar === 10 && rand() < 0.2) return [0.25, false]
      return null
    },
  }

  function onStep(step) {
    const bar = Math.floor(step / 16)
    const stepInBar = step % 16
    if (stepInBar === 0 && bar - engine._sectionStartBar >= engine._sectionBars) {
      enterSection(engine._sectionIndex + 1, bar)
    }
    const sec = cfg.sections[engine._sectionIndex]
    engine.bar = bar
    engine.stepInBar = stepInBar
    engine.barInSection = bar - engine._sectionStartBar
    emit('step', stepInBar, engine.barInSection, sec.name, bar)
    const res = patterns[sec.pattern]?.(stepInBar, bar - engine._sectionStartBar, engine._sectionBars)
    if (res) hit(res[0], res[1])
  }

  /** Advance the simulation. Call once per frame with delta seconds. */
  engine.update = (rawDt) => {
    const dt = Math.min(Math.max(rawDt, 0), 0.1)
    if (!engine.running) return
    engine.time += dt

    // Intro progress & master gain
    if (engine.intro < 1) engine.intro = Math.min(1, engine.intro + dt / introDuration)
    engine.gain = reducedMotion ? 1 : smoothstep(0.42, 0.95, engine.intro)

    // Sequencer — starts once the rig has landed. Handle multiple steps per frame.
    if (engine.time >= beatStart) {
      const step = Math.floor((((engine.time - beatStart) * cfg.bpm) / 60) * 4)
      if (engine._step < 0) {
        engine._step = step - 1
        engine.playing = true
        emit('section', engine.section, engine._sectionBars)
      }
      while (engine._step < step) {
        engine._step++
        onStep(engine._step)
      }
    }

    // Scheduled (delayed) heavy waves
    if (engine._scheduled.length) {
      for (let i = engine._scheduled.length - 1; i >= 0; i--) {
        const s = engine._scheduled[i]
        if (engine.time >= s.at) {
          emitWave(s.strength, s.heavy)
          engine._scheduled.splice(i, 1)
        }
      }
    }

    // Cone spring (semi-implicit Euler, fixed sub-steps for stability)
    const omega = TAU * cfg.coneFrequency
    const zeta = cfg.coneDamping
    const subSteps = Math.max(1, Math.ceil(dt / (1 / 240)))
    const h = dt / subSteps
    for (let i = 0; i < subSteps; i++) {
      const acc = -omega * omega * engine._x - 2 * zeta * omega * engine._vel
      engine._vel += acc * h
      engine._x += engine._vel * h
    }

    // Envelopes
    engine.kick *= Math.exp(-cfg.kickDecay * dt)
    engine.drop *= Math.exp(-cfg.dropDecay * dt)
    engine.impact *= Math.exp(-cfg.impactDecay * dt)
    engine.shock *= Math.exp(-4.2 * dt)
    engine.intensity += (engine._targetIntensity - engine.intensity) * (1 - Math.exp(-cfg.intensityEase * dt))

    const t = engine.time
    const lowAmp = 0.45 + engine.intensity * 0.55
    engine.low = (Math.sin(TAU * 0.85 * t) * 0.65 + Math.sin(TAU * 1.9 * t + 1.3) * 0.35) * lowAmp
    engine.mid =
      (Math.sin(TAU * 13 * t) * 0.6 + Math.sin(TAU * 19.5 * t + 2.1) * 0.4) *
      (0.35 + engine.intensity * 0.65) *
      (0.5 + Math.min(engine.kick, 1))

    // Spring excursion normalised: an impulse of strength 1 peaks around 1.0
    const springNorm = engine._x * (omega / cfg.coneImpulse) * 1.6
    engine.cone =
      engine.gain *
      motionScale *
      (springNorm + engine.low * cfg.lfoAmount + engine.mid * cfg.midAmount)

    engine.energy = Math.min(1, engine.intensity * 0.3 + Math.min(engine.kick, 1.2) * 0.6) * engine.gain

    if (engine._listeners.size) engine._listeners.forEach((fn) => fn(engine))
  }

  engine.start = () => {
    engine.running = true
  }
  engine.subscribe = (fn) => {
    engine._listeners.add(fn)
    return () => engine._listeners.delete(fn)
  }
  /** listen to discrete musical events (used by the Web Audio synth) */
  engine.onEvent = (fn) => {
    engine._events.add(fn)
    return () => engine._events.delete(fn)
  }
  /**
   * A speaker hit the floor: camera shock, dust burst at (x, y, z) with the
   * given footprint radius, and — for heavy landings — a cone slam + waves.
   */
  engine.land = (strength, x = 0, y = 0, z = 0, radius = 1) => {
    const slot = engine.landCount % LAND_SLOTS
    engine.landTimes[slot] = engine.time
    engine.landPos.set([x, y, z, radius], slot * 4)
    engine.landStrengths[slot] = strength
    engine.landCount++
    engine.shock = Math.max(engine.shock, strength)
    engine.impact = Math.max(engine.impact, strength * 0.8)
    if (strength > 0.8) {
      engine._vel -= strength * cfg.coneImpulse * 0.8
      engine.drop = Math.max(engine.drop, 0.8)
      cfg.heavyWaveDelays.forEach((d, i) => {
        engine._scheduled.push({ at: engine.time + d, strength: strength * (1 - i * 0.2), heavy: true })
      })
    }
    emit('land', strength)
  }

  enterSection(0, 0)
  return engine
}

/* ---------------------------------------------------------------------- */
/* React glue                                                              */
/* ---------------------------------------------------------------------- */

export const BassContext = createContext(null)

/** Create a bass engine once per component lifetime. */
export function useCreateBassEngine({ reducedMotion } = {}) {
  return useMemo(() => createBassEngine({ reducedMotion }), [reducedMotion])
}

/** Access the shared engine (inside or outside the Canvas). */
export function useBassSimulation() {
  const engine = useContext(BassContext)
  if (!engine) throw new Error('useBassSimulation must be used inside <BassContext.Provider>')
  return engine
}
