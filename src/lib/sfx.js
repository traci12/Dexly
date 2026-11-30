import { getAudioContext } from './audio.js'

// Small synthesised sound effects (no audio files): taps, list hover, Rotom's electric zaps and
// "talking", and the start chime. They only play once sound is unlocked (after the first tap);
// sounds scheduled before that would otherwise all burst out at once later.

let master = null
let noise = null

function out() {
  const ctx = getAudioContext()
  if (!ctx || ctx.state !== 'running') return null
  if (!master) {
    master = ctx.createGain()
    master.gain.value = 0.55
    master.connect(ctx.destination)
  }
  return ctx
}

function noiseBuffer(ctx) {
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  return noise
}

// One short tone with a quick attack and decay.
function tone(ctx, { type = 'sine', from, to = from, at = 0, length = 0.05, volume = 0.1 }) {
  const t = ctx.currentTime + at
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(from, t)
  if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, t + length)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.005)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
  osc.connect(gain).connect(master)
  osc.start(t)
  osc.stop(t + length + 0.02)
}

/** Tap on a button, link, tab… a soft "pop". */
export function sfxClick() {
  const ctx = out()
  if (!ctx) return
  tone(ctx, { type: 'triangle', from: 700, to: 1250, length: 0.06, volume: 0.16 })
}

let lastHover = 0
/** Pointer moves onto a list card: a tiny high blip, pitched a little by `seed`. */
export function sfxHover(seed = 0) {
  const ctx = out()
  if (!ctx) return
  const now = performance.now()
  if (now - lastHover < 45) return
  lastHover = now
  tone(ctx, { type: 'sine', from: 1900 + (seed % 7) * 70, length: 0.035, volume: 0.05 })
}

/** Rotom zipping: a crackly electric zap sweeping down. `power` 0.5–1.5 for bigger zips. */
export function sfxZap(power = 1) {
  const ctx = out()
  if (!ctx) return
  const t = ctx.currentTime
  const length = 0.18 + 0.12 * power
  const src = ctx.createBufferSource()
  src.buffer = noiseBuffer(ctx)
  const band = ctx.createBiquadFilter()
  band.type = 'bandpass'
  band.Q.value = 6
  band.frequency.setValueAtTime(4200, t)
  band.frequency.exponentialRampToValueAtTime(700, t + length)
  const gain = ctx.createGain()
  // crackle: the level flickers on and off a few times
  gain.gain.setValueAtTime(0.0001, t)
  for (let i = 0; i < 6; i++) {
    const at = t + (i / 6) * length
    gain.gain.setValueAtTime(i % 2 ? 0.05 : 0.32 * power, at)
  }
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
  src.connect(band).connect(gain).connect(master)
  src.start(t)
  src.stop(t + length + 0.02)
  tone(ctx, { type: 'square', from: 1600, to: 180, length: length * 0.9, volume: 0.05 * power })
}

/** One "syllable" of Rotom's electric chatter. */
export function sfxBlip() {
  const ctx = out()
  if (!ctx) return
  tone(ctx, { type: 'square', from: 520 + Math.random() * 520, length: 0.045, volume: 0.06 })
  tone(ctx, { type: 'sawtooth', from: 2400, to: 900, at: 0.01, length: 0.03, volume: 0.025 })
}

/** Bright flash when Rotom jumps at the screen. */
export function sfxFlash() {
  const ctx = out()
  if (!ctx) return
  tone(ctx, { type: 'sawtooth', from: 200, to: 2600, length: 0.22, volume: 0.07 })
  sfxZap(1.4)
}

/** Two-note start chime. */
export function sfxStart() {
  const ctx = out()
  if (!ctx) return
  tone(ctx, { type: 'square', from: 1318.5, length: 0.2, volume: 0.09 })
  tone(ctx, { type: 'square', from: 1975.5, at: 0.09, length: 0.22, volume: 0.09 })
}

// Every tap on something interactive pops — except where an element brings its own sound
// (data-sfx="off" on it or a parent).
if (typeof document !== 'undefined') {
  document.addEventListener(
    'click',
    (event) => {
      const target = event.target instanceof Element ? event.target : null
      const el = target?.closest('a[href], button, [role="tab"], [role="button"], summary, label, select')
      if (!el || el.closest('[data-sfx="off"]')) return
      sfxClick()
    },
    true,
  )
}
