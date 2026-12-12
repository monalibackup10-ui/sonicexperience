import { sceneConfig } from '../config/sceneConfig.js'

/**
 * Web Audio bass synth, driven by the same bass engine as the visuals, so
 * every kick you hear is the cone punch, dust jump and wave ring you see.
 * Everything is synthesised (no audio files): kick, sub-bass line, hats,
 * claps, build-up riser + snare roll, drop boom + crash, breakdown pad and
 * a heavy thud when a speaker lands.
 *
 * Browsers only allow audio after a user gesture, so call enable() from a
 * click handler. Audio starts muted.
 */

// A-minor progression, one root per bar (A1 F1 C2 G1)
const ROOTS = [55, 43.65, 65.41, 49]

export function createBassSynth(engine, { getChapter } = {}) {
  let ctx = null
  let master = null
  let bus = null
  let verbSend = null
  let noise = null
  let enabled = false
  let unsubscribe = null
  let unFrame = null
  let riser = null
  const listeners = new Set()

  const notify = () => listeners.forEach((fn) => fn(enabled))

  function makeNoise() {
    const len = ctx.sampleRate * 2
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    return buf
  }

  function makeImpulse(seconds = 2.2) {
    const len = Math.floor(ctx.sampleRate * seconds)
    const buf = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c)
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2)
    }
    return buf
  }

  function init() {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return false
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = 0
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -14
    comp.knee.value = 8
    comp.ratio.value = 4
    comp.attack.value = 0.004
    comp.release.value = 0.18
    bus = ctx.createGain()
    bus.gain.value = 0.9
    bus.connect(comp)
    comp.connect(master)
    master.connect(ctx.destination)

    const verb = ctx.createConvolver()
    verb.buffer = makeImpulse()
    verbSend = ctx.createGain()
    verbSend.gain.value = 0.28
    verbSend.connect(verb)
    verb.connect(comp)

    noise = makeNoise()
    unsubscribe = engine.onEvent(onEvent)
    // follow the page: full level on the hero, quieter further down
    unFrame = engine.subscribe(() => {
      if (!enabled || !ctx) return
      const ch = getChapter ? getChapter() : 0
      const level = 0.85 * (ch < 1 ? 1 - ch * 0.7 : 0.3)
      master.gain.setTargetAtTime(level, ctx.currentTime, 0.25)
    })
    document.addEventListener('visibilitychange', onVisibility)
    return true
  }

  function onVisibility() {
    if (!ctx) return
    if (document.hidden) ctx.suspend()
    else if (enabled) ctx.resume()
  }

  // ---- voices --------------------------------------------------------
  const env = (g, t, peak, attack, decay) => {
    g.gain.cancelScheduledValues(t)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(peak, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay)
  }

  function noiseVoice(t, { type = 'highpass', freq = 8000, q = 0.7, peak = 0.2, attack = 0.001, decay = 0.05, send = 0 }) {
    const src = ctx.createBufferSource()
    src.buffer = noise
    src.playbackRate.value = 0.9 + Math.random() * 0.2
    const f = ctx.createBiquadFilter()
    f.type = type
    f.frequency.value = freq
    f.Q.value = q
    const g = ctx.createGain()
    env(g, t, peak, attack, decay)
    src.connect(f).connect(g).connect(bus)
    if (send) {
      const s = ctx.createGain()
      s.gain.value = send
      g.connect(s).connect(verbSend)
    }
    src.start(t, Math.random() * 1.5)
    src.stop(t + attack + decay + 0.05)
    return f
  }

  function kick(t, s) {
    const o = ctx.createOscillator()
    o.type = 'sine'
    o.frequency.setValueAtTime(165, t)
    o.frequency.exponentialRampToValueAtTime(48, t + 0.12)
    const g = ctx.createGain()
    env(g, t, 0.95 * s, 0.003, 0.42)
    o.connect(g).connect(bus)
    o.start(t)
    o.stop(t + 0.5)
    // beater click so it reads on small speakers
    noiseVoice(t, { type: 'highpass', freq: 2500, peak: 0.12 * s, decay: 0.018 })
  }

  function boom(t) {
    const o = ctx.createOscillator()
    o.type = 'sine'
    o.frequency.setValueAtTime(70, t)
    o.frequency.exponentialRampToValueAtTime(33, t + 1.4)
    const g = ctx.createGain()
    env(g, t, 0.9, 0.01, 1.9)
    o.connect(g).connect(bus)
    o.start(t)
    o.stop(t + 2)
    noiseVoice(t, { type: 'highpass', freq: 4500, peak: 0.16, attack: 0.005, decay: 1.6, send: 0.8 })
  }

  function thud(t, s) {
    const o = ctx.createOscillator()
    o.type = 'sine'
    o.frequency.setValueAtTime(95, t)
    o.frequency.exponentialRampToValueAtTime(30, t + 0.35)
    const g = ctx.createGain()
    env(g, t, 0.9 * s, 0.004, 0.55 + s * 0.5)
    o.connect(g).connect(bus)
    o.start(t)
    o.stop(t + 1.2)
    noiseVoice(t, { type: 'lowpass', freq: 420, q: 0.5, peak: 0.55 * s, attack: 0.002, decay: 0.28 })
    noiseVoice(t + 0.01, { type: 'bandpass', freq: 1800, q: 1.2, peak: 0.06 * s, decay: 0.12, send: 0.5 })
  }

  function bass(t, freq, len = 0.2, peak = 0.32) {
    const f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.Q.value = 7
    f.frequency.setValueAtTime(900, t)
    f.frequency.exponentialRampToValueAtTime(170, t + len)
    const g = ctx.createGain()
    env(g, t, peak, 0.006, len)
    f.connect(g).connect(bus)
    for (const [type, mul, det] of [
      ['sawtooth', 1, -7],
      ['square', 1, 7],
      ['sine', 0.5, 0],
    ]) {
      const o = ctx.createOscillator()
      o.type = type
      o.frequency.value = freq * mul * 2 // one octave up so laptops can play it
      o.detune.value = det
      o.connect(f)
      o.start(t)
      o.stop(t + len + 0.05)
    }
  }

  function hat(t, open = false, peak = 0.07) {
    noiseVoice(t, { type: 'highpass', freq: 8200, peak, decay: open ? 0.22 : 0.035, send: open ? 0.2 : 0 })
  }

  function clap(t, peak = 0.22) {
    for (let i = 0; i < 3; i++) noiseVoice(t + i * 0.011, { type: 'bandpass', freq: 1250, q: 0.9, peak: peak * 0.6, decay: 0.012 })
    noiseVoice(t + 0.033, { type: 'bandpass', freq: 1150, q: 0.8, peak, decay: 0.2, send: 0.6 })
  }

  function snare(t, s) {
    noiseVoice(t, { type: 'bandpass', freq: 1800 + s * 2500, q: 0.7, peak: 0.08 + s * 0.12, decay: 0.09, send: 0.35 })
  }

  function startRiser(bars) {
    stopRiser()
    const t = ctx.currentTime + 0.01
    const dur = (bars * 4 * 60) / sceneConfig.bass.bpm
    const src = ctx.createBufferSource()
    src.buffer = noise
    src.loop = true
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.Q.value = 2.5
    f.frequency.setValueAtTime(350, t)
    f.frequency.exponentialRampToValueAtTime(7000, t + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(0.16, t + dur * 0.92)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(f).connect(g).connect(bus)
    const s = ctx.createGain()
    s.gain.value = 0.5
    g.connect(s).connect(verbSend)
    src.start(t)
    src.stop(t + dur + 0.05)
    riser = src
  }

  function stopRiser() {
    if (riser) {
      try {
        riser.stop()
      } catch {
        /* already stopped */
      }
      riser = null
    }
  }

  function pad(bars) {
    const t = ctx.currentTime + 0.01
    const dur = (bars * 4 * 60) / sceneConfig.bass.bpm
    const f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = 900
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(0.05, t + 0.9)
    g.gain.setValueAtTime(0.05, t + dur - 0.6)
    g.gain.linearRampToValueAtTime(0.0001, t + dur)
    f.connect(g).connect(bus)
    const s = ctx.createGain()
    s.gain.value = 0.6
    g.connect(s).connect(verbSend)
    for (const hz of [220, 261.63, 329.63, 440]) {
      for (const det of [-9, 9]) {
        const o = ctx.createOscillator()
        o.type = 'sawtooth'
        o.frequency.value = hz
        o.detune.value = det
        o.connect(f)
        o.start(t)
        o.stop(t + dur + 0.1)
      }
    }
  }

  // ---- engine events → voices -----------------------------------------
  function onEvent(type, a, b, c, d) {
    if (!enabled || !ctx || ctx.state !== 'running') return
    const t = ctx.currentTime + 0.005
    if (type === 'land') {
      thud(t, a)
      if (a > 0.8) noiseVoice(t, { type: 'highpass', freq: 3500, peak: 0.08, decay: 1.2, send: 0.9 })
    } else if (type === 'hit') {
      const [s, heavy, section] = [a, b, c]
      if (section === 'build') snare(t, s)
      else kick(t, Math.min(1, 0.55 + s * 0.45))
      if (heavy) {
        stopRiser()
        boom(t)
      }
    } else if (type === 'section') {
      if (a === 'build') startRiser(b)
      else if (a === 'breakdown') pad(b)
    } else if (type === 'step') {
      const [step, , section, bar] = [a, b, c, d]
      const root = ROOTS[bar % ROOTS.length]
      if (section === 'groove') {
        if (step % 4 === 2) hat(t, false, 0.06)
        if (step === 4 || step === 12) clap(t, 0.16)
        if (step % 4 === 2) bass(t, root, 0.18, 0.26)
      } else if (section === 'drop') {
        if (step % 2 === 0) hat(t, step % 4 === 2, step % 4 === 2 ? 0.07 : 0.045)
        if (step === 4 || step === 12) clap(t, 0.24)
        if ([2, 3, 6, 10, 11, 14].includes(step)) bass(t, root, 0.14, 0.32)
      } else if (section === 'build') {
        hat(t, false, 0.02 + (step / 16) * 0.03)
      } else if (section === 'breakdown') {
        if (step % 8 === 4) hat(t, true, 0.035)
        if (step === 0) bass(t, root, 1.2, 0.16)
      }
    }
  }

  return {
    get enabled() {
      return enabled
    },
    /** must be called from a user gesture (click / tap / key) */
    async enable() {
      if (!ctx && !init()) return false
      enabled = true
      await ctx.resume()
      master.gain.cancelScheduledValues(ctx.currentTime)
      master.gain.setTargetAtTime(0.85, ctx.currentTime, 0.2)
      notify()
      return true
    },
    disable() {
      enabled = false
      stopRiser()
      if (ctx) {
        master.gain.setTargetAtTime(0, ctx.currentTime, 0.08)
        setTimeout(() => !enabled && ctx.suspend(), 400)
      }
      notify()
    },
    toggle() {
      return enabled ? this.disable() : this.enable()
    },
    onChange(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    dispose() {
      unsubscribe?.()
      unFrame?.()
      document.removeEventListener('visibilitychange', onVisibility)
      ctx?.close()
    },
  }
}
