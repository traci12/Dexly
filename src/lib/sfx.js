import { duckMusic } from './music.js'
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

// ---------- Adventure (radar, encounters, battle, EXP, level up, evolution) ----------

const note = (n) => 440 * 2 ** ((n - 69) / 12) // MIDI note → Hz

// A filtered noise burst (hits, thuds, whooshes, rumbles).
function noiseHit(ctx, { at = 0, length = 0.15, from = 3000, to = 300, type = 'lowpass', q = 1, volume = 0.3 }) {
  const t = ctx.currentTime + at
  const src = ctx.createBufferSource()
  src.buffer = noiseBuffer(ctx)
  const filter = ctx.createBiquadFilter()
  filter.type = type
  filter.Q.value = q
  filter.frequency.setValueAtTime(from, t)
  filter.frequency.exponentialRampToValueAtTime(to, t + length)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(volume, t)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length)
  src.connect(filter).connect(gain).connect(master)
  src.start(t)
  src.stop(t + length + 0.02)
}

// A little tune: [[midi note, beats], …] (0 = rest).
function tune(ctx, notes, { beat = 0.11, type = 'square', volume = 0.08, at = 0 } = {}) {
  let t = at
  for (const [n, beats] of notes) {
    if (n) tone(ctx, { type, from: note(n), at: t, length: beats * beat * 0.95, volume })
    t += beats * beat
  }
  return t
}

/** Radar ping while scanning. */
export function sfxRadar() {
  const ctx = out()
  if (!ctx) return
  tone(ctx, { type: 'sine', from: 1480, to: 1320, length: 0.32, volume: 0.07 })
  tone(ctx, { type: 'sine', from: 2960, length: 0.08, volume: 0.02 })
}

/** A wild Pokémon appears: quick jingle; rarer ones get a bigger one. */
export function sfxEncounter(rarity = 'normal') {
  const ctx = out()
  if (!ctx) return
  if (rarity === 'legendary') {
    noiseHit(ctx, { length: 1.2, from: 400, to: 60, volume: 0.35 }) // rumble
    tune(ctx, [[45, 2], [52, 2], [57, 2], [64, 4]], { beat: 0.14, type: 'sawtooth', volume: 0.07, at: 0.15 })
    tune(ctx, [[81, 1], [84, 1], [88, 1], [93, 3]], { beat: 0.08, type: 'square', volume: 0.05, at: 1.3 })
  } else if (rarity === 'pseudo') {
    tune(ctx, [[72, 1], [76, 1], [79, 1], [84, 1], [88, 1], [91, 3]], { beat: 0.07, volume: 0.07 })
    tune(ctx, [[96, 1], [100, 1], [103, 2]], { beat: 0.06, type: 'sine', volume: 0.04, at: 0.45 })
  } else {
    tune(ctx, [[67, 1], [71, 1], [74, 1], [79, 2]], { beat: 0.07, volume: 0.07 })
  }
}

/** Battle starts: a whoosh and two notes. */
export function sfxBattleStart() {
  const ctx = out()
  if (!ctx) return
  noiseHit(ctx, { length: 0.35, from: 6000, to: 400, type: 'bandpass', q: 2, volume: 0.25 })
  tune(ctx, [[64, 1], [76, 2]], { beat: 0.09, volume: 0.07, at: 0.1 })
}

/** An attack lands. `m` = effectiveness (×2 super effective, ×½ not very effective). */
export function sfxHit(m = 1) {
  const ctx = out()
  if (!ctx) return
  if (m >= 2) {
    noiseHit(ctx, { length: 0.12, from: 5000, to: 600, volume: 0.42 })
    noiseHit(ctx, { at: 0.1, length: 0.18, from: 4000, to: 200, volume: 0.38 })
    tone(ctx, { type: 'square', from: 900, to: 140, length: 0.22, volume: 0.07 })
  } else if (m < 1) {
    noiseHit(ctx, { length: 0.12, from: 900, to: 200, volume: 0.22 })
  } else {
    noiseHit(ctx, { length: 0.14, from: 2600, to: 250, volume: 0.34 })
    tone(ctx, { type: 'square', from: 520, to: 160, length: 0.12, volume: 0.05 })
  }
}

/** A Pokémon faints: a falling tone and a thump. */
export function sfxFaint() {
  const ctx = out()
  if (!ctx) return
  tone(ctx, { type: 'square', from: 700, to: 70, length: 0.8, volume: 0.07 })
  noiseHit(ctx, { at: 0.7, length: 0.25, from: 300, to: 50, volume: 0.35 })
}

/** Victory jingle. */
export function sfxWin() {
  const ctx = out()
  if (!ctx) return
  tune(ctx, [[67, 1], [72, 1], [76, 1], [79, 2], [76, 1], [79, 4]], { beat: 0.1, volume: 0.075 })
  tune(ctx, [[55, 2], [60, 2], [64, 5]], { beat: 0.1, type: 'triangle', volume: 0.08 })
}

/** Lost the battle: a sad little descent. */
export function sfxLose() {
  const ctx = out()
  if (!ctx) return
  tune(ctx, [[67, 2], [63, 2], [60, 2], [55, 5]], { beat: 0.14, type: 'triangle', volume: 0.09 })
}

/** EXP filling up: a quick rising sweep with ticks. */
export function sfxExp(seconds = 0.9) {
  const ctx = out()
  if (!ctx) return
  tone(ctx, { type: 'sine', from: 380, to: 1500, length: seconds, volume: 0.05 })
  const ticks = Math.round(seconds / 0.06)
  for (let i = 0; i < ticks; i++) tone(ctx, { type: 'square', from: 900 + i * 40, at: i * 0.06, length: 0.025, volume: 0.025 })
}

/** Level up! */
export function sfxLevelUp() {
  const ctx = out()
  if (!ctx) return
  tune(ctx, [[72, 1], [76, 1], [79, 1], [84, 1], [0, 1], [79, 1], [84, 4]], { beat: 0.08, volume: 0.075 })
}

/** Evolution, part 1: a rising, shimmering charge (about `seconds` long). */
export function sfxEvolveCharge(seconds = 3.4) {
  const ctx = out()
  if (!ctx) return
  const t = ctx.currentTime
  const osc = ctx.createOscillator()
  const lfo = ctx.createOscillator()
  const lfoGain = ctx.createGain()
  const gain = ctx.createGain()
  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(180, t)
  osc.frequency.exponentialRampToValueAtTime(1400, t + seconds)
  lfo.frequency.setValueAtTime(5, t)
  lfo.frequency.linearRampToValueAtTime(18, t + seconds)
  lfoGain.gain.value = 40
  lfo.connect(lfoGain).connect(osc.frequency)
  gain.gain.setValueAtTime(0.0001, t)
  gain.gain.exponentialRampToValueAtTime(0.06, t + 0.4)
  gain.gain.setValueAtTime(0.06, t + seconds - 0.2)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
  osc.connect(gain).connect(master)
  osc.start(t)
  lfo.start(t)
  osc.stop(t + seconds + 0.05)
  lfo.stop(t + seconds + 0.05)
  for (let i = 0; i < seconds / 0.25; i++)
    tone(ctx, { type: 'sine', from: 1800 + Math.random() * 1600, at: i * 0.25, length: 0.1, volume: 0.025 })
}

/** Evolution, part 2: congratulations fanfare. */
export function sfxEvolveDone() {
  const ctx = out()
  if (!ctx) return
  noiseHit(ctx, { length: 0.5, from: 8000, to: 1500, type: 'highpass', volume: 0.2 })
  tune(ctx, [[72, 1], [72, 1], [72, 1], [76, 3], [74, 1], [76, 1], [79, 6]], { beat: 0.1, volume: 0.075 })
  tune(ctx, [[60, 3], [64, 3], [67, 6]], { beat: 0.1, type: 'triangle', volume: 0.08 })
}

/** Got away safely: a quick whoosh. */
export function sfxRun() {
  const ctx = out()
  if (!ctx) return
  noiseHit(ctx, { length: 0.3, from: 2500, to: 6000, type: 'bandpass', q: 3, volume: 0.22 })
  tune(ctx, [[79, 1], [74, 1], [67, 2]], { beat: 0.06, type: 'triangle', volume: 0.06, at: 0.05 })
}

/** Chansey heals your partner: the classic little healing chime. */
export function sfxHeal() {
  const ctx = out()
  if (!ctx) return
  tune(ctx, [[76, 1], [79, 1], [84, 1], [88, 2], [84, 1], [91, 4]], { beat: 0.1, type: 'sine', volume: 0.09 })
  tune(ctx, [[64, 3], [67, 3], [72, 4]], { beat: 0.1, type: 'triangle', volume: 0.06 })
}

/** Your partner is annoyed: a low grumble. */
export function sfxGrumble() {
  const ctx = out()
  if (!ctx) return
  tone(ctx, { type: 'sawtooth', from: 140, to: 90, length: 0.35, volume: 0.06 })
  tone(ctx, { type: 'square', from: 220, to: 160, at: 0.05, length: 0.25, volume: 0.03 })
}

/** A stat rises (up = true): quick climbing chirps; or falls: falling ones. */
export function sfxStat(up = true) {
  const ctx = out()
  if (!ctx) return
  for (let i = 0; i < 4; i++) {
    const from = up ? 500 + i * 160 : 1100 - i * 160
    tone(ctx, { type: 'triangle', from, to: from * (up ? 1.4 : 0.7), at: i * 0.07, length: 0.08, volume: 0.05 })
  }
}

// ---------- Mega Evolution & Z-Moves ----------

/**
 * Mega Evolution (≈3 s, plays with the Mega scene): the Key Stone's chime, a rising rainbow
 * arpeggio while the light wraps around, a swelling chord, then the shell bursts with a big
 * triumphant hit.
 */
export function sfxMegaEvolve() {
  const ctx = out()
  if (!ctx) return
  duckMusic(3.6)
  // Key Stone chime
  tone(ctx, { type: 'triangle', from: 1568, length: 0.5, volume: 0.07 })
  tone(ctx, { type: 'triangle', from: 2093, at: 0.12, length: 0.6, volume: 0.06 })
  // rising arpeggio (two octaves, faster and faster)
  const steps = [60, 64, 67, 71, 72, 76, 79, 83, 84, 88, 91, 95, 96]
  let t = 0.45
  steps.forEach((n, i) => {
    tone(ctx, { type: 'square', from: note(n), at: t, length: 0.12, volume: 0.035 })
    tone(ctx, { type: 'sine', from: note(n + 12), at: t, length: 0.1, volume: 0.025 })
    t += 0.12 - i * 0.004
  })
  // swelling chord under it
  for (const [n, v] of [
    [48, 0.06],
    [55, 0.05],
    [60, 0.05],
    [64, 0.04],
  ])
    tone(ctx, { type: 'sawtooth', from: note(n), to: note(n + 12), at: 0.5, length: 1.7, volume: v })
  noiseHit(ctx, { at: 0.5, length: 1.6, from: 400, to: 6000, type: 'bandpass', q: 3, volume: 0.06 })
  // the shell bursts
  noiseHit(ctx, { at: 2.1, length: 0.7, from: 7000, to: 200, volume: 0.32 })
  tone(ctx, { type: 'sawtooth', from: 110, to: 55, at: 2.1, length: 0.6, volume: 0.12 })
  tune(ctx, [[72, 1], [76, 1], [79, 1], [84, 4]], { beat: 0.1, type: 'square', volume: 0.06, at: 2.2 })
  tune(ctx, [[60, 3], [67, 4]], { beat: 0.1, type: 'triangle', volume: 0.07, at: 2.2 })
}

/** Gathering Z-Power (≈1.5 s): a deep rising roar and a bright power-up chord. */
export function sfxZPower() {
  const ctx = out()
  if (!ctx) return
  duckMusic(4.2)
  tone(ctx, { type: 'sawtooth', from: 70, to: 280, length: 1.4, volume: 0.1 })
  tone(ctx, { type: 'square', from: 140, to: 560, length: 1.4, volume: 0.04 })
  noiseHit(ctx, { length: 1.4, from: 300, to: 5000, type: 'bandpass', q: 2, volume: 0.12 })
  for (const [n, at] of [
    [67, 0.9],
    [72, 1.0],
    [76, 1.1],
    [79, 1.2],
  ])
    tone(ctx, { type: 'square', from: note(n), at, length: 0.5, volume: 0.045 })
}

/** The Z-Move strikes (≈2 s): a big hit with its type's own sound on top. */
export function sfxZMove(type) {
  const ctx = out()
  if (!ctx) return
  const layer = {
    fire: () => {
      noiseHit(ctx, { length: 1.8, from: 900, to: 120, volume: 0.35 })
      tone(ctx, { type: 'sawtooth', from: 90, to: 40, length: 1.6, volume: 0.1 })
    },
    water: () => {
      for (let i = 0; i < 4; i++) noiseHit(ctx, { at: i * 0.35, length: 0.6, from: 400 + i * 300, to: 3000, type: 'bandpass', q: 4, volume: 0.18 })
    },
    grass: () => {
      tune(ctx, [[72, 1], [79, 1], [84, 1], [88, 3]], { beat: 0.1, type: 'triangle', volume: 0.06 })
      noiseHit(ctx, { at: 0.5, length: 1, from: 2000, to: 6000, type: 'highpass', volume: 0.12 })
    },
    electric: () => {
      for (let i = 0; i < 7; i++) {
        tone(ctx, { type: 'sawtooth', from: 1800, to: 120, at: i * 0.18, length: 0.14, volume: 0.07 })
        noiseHit(ctx, { at: i * 0.18, length: 0.08, from: 8000, to: 2000, type: 'highpass', volume: 0.2 })
      }
    },
    ice: () => {
      for (let i = 0; i < 8; i++) tone(ctx, { type: 'sine', from: 2000 + i * 260, at: i * 0.12, length: 0.4, volume: 0.04 })
      noiseHit(ctx, { at: 0.9, length: 0.5, from: 9000, to: 3000, type: 'highpass', volume: 0.2 })
    },
    fighting: () => {
      for (let i = 0; i < 9; i++) noiseHit(ctx, { at: 0.24 + i * 0.14, length: 0.09, from: 2500, to: 200, volume: 0.32 })
    },
    poison: () => {
      for (let i = 0; i < 10; i++) tone(ctx, { type: 'sine', from: 300 + Math.random() * 500, to: 900, at: i * 0.15, length: 0.12, volume: 0.06 })
    },
    ground: () => {
      noiseHit(ctx, { length: 1.8, from: 300, to: 40, volume: 0.45 })
      tone(ctx, { type: 'sine', from: 55, to: 30, length: 1.8, volume: 0.18 })
    },
    rock: () => {
      tone(ctx, { type: 'sawtooth', from: 200, to: 60, length: 1.1, volume: 0.08 })
      noiseHit(ctx, { at: 1.1, length: 0.9, from: 1500, to: 60, volume: 0.45 })
    },
    flying: () => {
      noiseHit(ctx, { length: 0.8, from: 500, to: 4000, type: 'bandpass', q: 2, volume: 0.2 })
      noiseHit(ctx, { at: 0.9, length: 0.6, from: 5000, to: 300, type: 'bandpass', q: 2, volume: 0.25 })
    },
    psychic: () => {
      for (let i = 0; i < 6; i++) tone(ctx, { type: 'sine', from: 600, to: 1200, at: i * 0.25, length: 0.35, volume: 0.05 })
      tone(ctx, { type: 'triangle', from: 300, to: 310, length: 1.6, volume: 0.05 })
    },
    bug: () => {
      for (let i = 0; i < 12; i++) tone(ctx, { type: 'square', from: 900 + (i % 3) * 120, at: i * 0.1, length: 0.06, volume: 0.04 })
    },
    ghost: () => {
      tone(ctx, { type: 'sine', from: 400, to: 180, length: 1.6, volume: 0.07 })
      tone(ctx, { type: 'sine', from: 410, to: 175, length: 1.6, volume: 0.07 })
      noiseHit(ctx, { length: 1.6, from: 1200, to: 300, type: 'bandpass', q: 6, volume: 0.1 })
    },
    dragon: () => {
      tone(ctx, { type: 'sawtooth', from: 120, to: 240, length: 0.9, volume: 0.1 })
      noiseHit(ctx, { at: 0.2, length: 1.2, from: 600, to: 200, volume: 0.25 })
    },
    dark: () => {
      tone(ctx, { type: 'sine', from: 160, to: 40, length: 1.8, volume: 0.16 })
      noiseHit(ctx, { length: 1.6, from: 3000, to: 100, volume: 0.2 })
    },
    steel: () => {
      for (let i = 0; i < 6; i++) tone(ctx, { type: 'square', from: 900 - i * 40, at: i * 0.18, length: 0.16, volume: 0.04 })
      noiseHit(ctx, { at: 1.2, length: 0.4, from: 9000, to: 2000, type: 'highpass', volume: 0.25 })
    },
    fairy: () => {
      tune(ctx, [[84, 1], [88, 1], [91, 1], [96, 1], [91, 1], [96, 3]], { beat: 0.09, type: 'triangle', volume: 0.06 })
      for (let i = 0; i < 6; i++) tone(ctx, { type: 'sine', from: 2500 + i * 300, at: 0.2 + i * 0.15, length: 0.2, volume: 0.03 })
    },
    normal: () => {
      noiseHit(ctx, { length: 0.9, from: 600, to: 3000, type: 'bandpass', q: 2, volume: 0.18 })
    },
    // 10,000,000 Volt Thunderbolt (≈3 s): a squeaky "Pi-ka…" as it charges with a rising hum and
    // crackles, "…chuuu!", seven rainbow zaps climbing a scale into the sky, then a colossal thunderclap
    pikashunium: () => {
      duckMusic(3.4)
      tone(ctx, { type: 'square', from: 1500, to: 1700, at: 0.05, length: 0.09, volume: 0.05 }) // pi
      tone(ctx, { type: 'square', from: 1150, to: 820, at: 0.17, length: 0.13, volume: 0.05 }) // ka
      tone(ctx, { type: 'sawtooth', from: 70, to: 520, at: 0.1, length: 1.0, volume: 0.07 })
      tone(ctx, { type: 'sine', from: 140, to: 1040, at: 0.1, length: 1.0, volume: 0.05 })
      for (let i = 0; i < 12; i++)
        noiseHit(ctx, {
          at: 0.12 + i * 0.08,
          length: 0.05,
          from: 9000,
          to: 3000,
          type: 'highpass',
          volume: 0.1 + i * 0.01,
        })
      tone(ctx, { type: 'triangle', from: 900, to: 1500, at: 0.85, length: 0.35, volume: 0.06 }) // chuuu!
      ;[60, 62, 64, 65, 67, 69, 71].forEach((n, i) => {
        const at = 1.08 + i * 0.06
        tone(ctx, { type: 'sawtooth', from: note(n + 12), to: note(n + 24), at, length: 0.16, volume: 0.045 })
        noiseHit(ctx, { at, length: 0.1, from: 8000, to: 2500, type: 'highpass', volume: 0.14 })
      })
      tone(ctx, { type: 'sawtooth', from: 2400, to: 300, at: 1.6, length: 0.3, volume: 0.06 })
      // the thunderclap and its long rumble
      noiseHit(ctx, { at: 1.9, length: 0.25, from: 12000, to: 3000, type: 'highpass', volume: 0.4 })
      noiseHit(ctx, { at: 1.9, length: 2.2, from: 5000, to: 40, volume: 0.5 })
      tone(ctx, { type: 'sine', from: 110, to: 28, at: 1.9, length: 1.6, volume: 0.28 })
      for (let i = 0; i < 6; i++)
        noiseHit(ctx, { at: 2.05 + i * 0.13, length: 0.07, from: 7000, to: 2000, type: 'highpass', volume: 0.12 })
    },
  }
  ;(layer[type] ?? layer.normal)()
  // the impact (signature Z-Moves bring their own)
  if (type === 'pikashunium') return
  noiseHit(ctx, { at: 1.1, length: 0.8, from: 6000, to: 80, volume: 0.35 })
  tone(ctx, { type: 'sine', from: 90, to: 35, at: 1.1, length: 0.7, volume: 0.2 })
}

/** A shiny Pokémon appears: the games' quick twinkly sparkle. */
export function sfxShiny() {
  const ctx = out()
  if (!ctx) return
  ;[96, 100, 103, 108, 103, 108].forEach((n, i) => tone(ctx, { type: 'sine', from: note(n), at: i * 0.055, length: 0.22, volume: 0.06 }))
  noiseHit(ctx, { at: 0.02, length: 0.5, from: 9000, to: 5000, type: 'highpass', volume: 0.1 })
}

/**
 * Battle Bond (≈2.6 s, with the scene): rushing water swells up while a heroic arpeggio climbs,
 * then a big splash and a bright chord as it becomes Ash-Greninja.
 */
export function sfxBattleBond() {
  const ctx = out()
  if (!ctx) return
  duckMusic(3)
  noiseHit(ctx, { length: 1.75, from: 300, to: 2600, type: 'bandpass', q: 1.2, volume: 0.32 })
  tone(ctx, { type: 'sine', from: 80, to: 220, length: 1.75, volume: 0.12 })
  tune(ctx, [[55, 1], [62, 1], [67, 1], [71, 1], [74, 1], [79, 1], [83, 1], [86, 2]], { beat: 0.16, type: 'triangle', volume: 0.06, at: 0.3 })
  // the burst
  noiseHit(ctx, { at: 1.75, length: 0.7, from: 5000, to: 200, volume: 0.45 })
  for (const n of [62, 67, 71, 74]) tone(ctx, { type: 'sawtooth', from: note(n), at: 1.75, length: 0.9, volume: 0.035 })
  tone(ctx, { type: 'square', from: note(86), at: 1.78, length: 0.5, volume: 0.04 })
}

// ---------- Status conditions ----------

/**
 * A status condition's sound (lib/conditions.js): a crackling flare (burn), bubbling (poison),
 * an electric zap (paralysis), a sleepy falling lullaby (sleep), icy crackles and a chime
 * (freeze), a wobbly whistle (confusion), a thud (flinch), a bright little chime (cured).
 */
export function sfxStatus(kind) {
  const ctx = out()
  if (!ctx) return
  switch (kind) {
    case 'brn':
      noiseHit(ctx, { length: 0.6, from: 1600, to: 300, volume: 0.25 })
      for (let i = 0; i < 4; i++) noiseHit(ctx, { at: 0.05 + i * 0.1, length: 0.05, from: 7000, to: 2500, type: 'highpass', volume: 0.1 })
      break
    case 'psn':
    case 'tox':
      for (let i = 0; i < 5; i++) tone(ctx, { type: 'sine', from: 220 + i * 70, to: 520 + i * 60, at: i * 0.08, length: 0.09, volume: 0.06 })
      break
    case 'par':
      noiseHit(ctx, { length: 0.25, from: 9000, to: 2000, type: 'highpass', volume: 0.22 })
      tone(ctx, { type: 'sawtooth', from: 1400, to: 200, length: 0.25, volume: 0.05 })
      noiseHit(ctx, { at: 0.18, length: 0.12, from: 8000, to: 3000, type: 'highpass', volume: 0.15 })
      break
    case 'slp':
      tune(ctx, [[76, 2], [72, 2], [69, 2], [64, 4]], { beat: 0.12, type: 'triangle', volume: 0.05 })
      break
    case 'frz':
      for (let i = 0; i < 6; i++) tone(ctx, { type: 'sine', from: 2400 + i * 260, at: i * 0.05, length: 0.15, volume: 0.035 })
      noiseHit(ctx, { length: 0.35, from: 10000, to: 4000, type: 'highpass', volume: 0.15 })
      break
    case 'confusion':
      tone(ctx, { type: 'sine', from: 600, to: 900, length: 0.2, volume: 0.05 })
      tone(ctx, { type: 'sine', from: 900, to: 500, at: 0.2, length: 0.2, volume: 0.05 })
      tone(ctx, { type: 'sine', from: 500, to: 800, at: 0.4, length: 0.2, volume: 0.05 })
      break
    case 'flinch':
      noiseHit(ctx, { length: 0.15, from: 800, to: 100, volume: 0.25 })
      break
    default:
      tune(ctx, [[84, 1], [88, 1], [91, 2]], { beat: 0.07, type: 'triangle', volume: 0.05 })
  }
}

// ---------- Abilities ----------

/** An ability's pop-up sliding out: a quick whoosh and a two-note "ding-ding". */
export function sfxAbility() {
  const ctx = out()
  if (!ctx) return
  noiseHit(ctx, { length: 0.18, from: 1200, to: 5000, type: 'bandpass', volume: 0.12 })
  tune(ctx, [[79, 1], [86, 2]], { at: 0.08, beat: 0.07, type: 'square', volume: 0.035 })
}

// ---------- Plus Moves ----------

/** A Mega Evolved Pokémon's Plus Move: a bright rising Mega chime and a shimmering swell. */
export function sfxPlus() {
  const ctx = out()
  if (!ctx) return
  tune(ctx, [[79, 1], [84, 1], [88, 1], [91, 2]], { beat: 0.06, type: 'triangle', volume: 0.05 })
  tone(ctx, { type: 'sawtooth', from: 400, to: 1200, length: 0.35, volume: 0.03 })
  noiseHit(ctx, { length: 0.4, from: 5000, to: 10000, type: 'highpass', volume: 0.08 })
}

// ---------- Strong / Agile Style ----------

/**
 * Strong Style: a heavy taiko hit and a low, powerful swell. Agile Style: two quick whooshes and
 * a bright rising flick.
 */
export function sfxStyle(style) {
  const ctx = out()
  if (!ctx) return
  if (style === 'strong') {
    tone(ctx, { type: 'sine', from: 120, to: 45, length: 0.5, volume: 0.32 })
    noiseHit(ctx, { length: 0.35, from: 900, to: 80, volume: 0.45 })
    tone(ctx, { type: 'sawtooth', from: 80, to: 160, at: 0.15, length: 0.7, volume: 0.07 })
    noiseHit(ctx, { at: 0.55, length: 0.3, from: 700, to: 60, volume: 0.35 })
    tune(ctx, [[43, 1], [50, 3]], { beat: 0.12, type: 'square', volume: 0.04, at: 0.2 })
  } else {
    noiseHit(ctx, { length: 0.16, from: 1500, to: 6000, type: 'bandpass', q: 2, volume: 0.3 })
    noiseHit(ctx, { at: 0.18, length: 0.16, from: 1500, to: 6000, type: 'bandpass', q: 2, volume: 0.3 })
    tone(ctx, { type: 'triangle', from: 900, to: 2600, at: 0.3, length: 0.25, volume: 0.05 })
    tone(ctx, { type: 'sine', from: note(91), at: 0.45, length: 0.3, volume: 0.04 })
  }
}

// ---------- Terastallization ----------

/**
 * Terastallize (≈2.6 s, with the scene): crystal chimes gather and climb, a glassy shimmer, then
 * the crystal shell shatters with a bright, glittering chord.
 */
export function sfxTerastallize() {
  const ctx = out()
  if (!ctx) return
  duckMusic(2.8)
  for (let i = 0; i < 12; i++) tone(ctx, { type: 'sine', from: note(84 + (i % 6) * 2 + Math.floor(i / 6) * 7), at: 0.1 + i * 0.11, length: 0.35, volume: 0.035 })
  tone(ctx, { type: 'triangle', from: 300, to: 1200, at: 0.2, length: 1.4, volume: 0.05 })
  noiseHit(ctx, { at: 0.2, length: 1.4, from: 6000, to: 12000, type: 'highpass', volume: 0.06 })
  // the shatter
  noiseHit(ctx, { at: 1.6, length: 0.5, from: 12000, to: 3000, type: 'highpass', volume: 0.4 })
  for (let i = 0; i < 8; i++) tone(ctx, { type: 'sine', from: 2600 + i * 350, at: 1.62 + i * 0.04, length: 0.25, volume: 0.03 })
  for (const n of [72, 76, 79, 84]) tone(ctx, { type: 'triangle', from: note(n), at: 1.65, length: 0.9, volume: 0.04 })
}

// ---------- Gigantamax ----------

/**
 * Gigantamax (≈3 s, with the scene): a deep rumble and storm wind as the Dynamax clouds roll in,
 * crackles of red lightning, a rising roar as the energy pours down, then a colossal boom.
 */
export function sfxGigantamax() {
  const ctx = out()
  if (!ctx) return
  duckMusic(3.4)
  noiseHit(ctx, { length: 2.1, from: 200, to: 900, volume: 0.35 })
  tone(ctx, { type: 'sine', from: 45, to: 90, length: 2.1, volume: 0.22 })
  tone(ctx, { type: 'sawtooth', from: 60, to: 240, at: 0.6, length: 1.5, volume: 0.08 })
  for (let i = 0; i < 6; i++) noiseHit(ctx, { at: 0.15 + i * 0.3, length: 0.08, from: 9000, to: 2500, type: 'highpass', volume: 0.15 })
  tune(ctx, [[43, 2], [46, 2], [50, 2], [55, 4]], { beat: 0.14, type: 'square', volume: 0.04, at: 0.9 })
  // the boom
  noiseHit(ctx, { at: 2.1, length: 1.1, from: 3000, to: 40, volume: 0.55 })
  tone(ctx, { type: 'sine', from: 90, to: 28, at: 2.1, length: 1, volume: 0.3 })
  for (const n of [43, 50, 55, 59]) tone(ctx, { type: 'sawtooth', from: note(n), at: 2.12, length: 0.8, volume: 0.03 })
}

/** Back to normal size: energy fizzling away with a falling tone. */
export function sfxGmaxEnd() {
  const ctx = out()
  if (!ctx) return
  tone(ctx, { type: 'sawtooth', from: 400, to: 60, length: 0.9, volume: 0.07 })
  noiseHit(ctx, { length: 1, from: 4000, to: 300, type: 'bandpass', q: 1, volume: 0.25 })
  for (let i = 0; i < 4; i++) tone(ctx, { type: 'triangle', from: 1400 - i * 250, at: 0.1 + i * 0.12, length: 0.12, volume: 0.04 })
}

// how each G-Max Move sounds on top of the Max Move boom
const GMAX_SOUND = {
  goldrush: (ctx, at) => {
    for (let i = 0; i < 10; i++) tone(ctx, { type: 'square', from: 2000 + (i % 3) * 400, at: at - 0.4 + i * 0.07, length: 0.08, volume: 0.03 })
  },
  cuddle: (ctx, at) => tune(ctx, [[84, 1], [88, 1], [91, 2]], { beat: 0.1, type: 'triangle', volume: 0.05, at: at - 0.3 }),
  finale: (ctx, at) => tune(ctx, [[79, 1], [84, 1], [88, 1], [91, 3]], { beat: 0.09, type: 'triangle', volume: 0.05, at: at - 0.3 }),
  sweetness: (ctx, at) => tune(ctx, [[81, 1], [85, 1], [88, 2]], { beat: 0.1, type: 'sine', volume: 0.05, at: at - 0.3 }),
  replenish: (ctx, at) => {
    for (let i = 0; i < 6; i++) tone(ctx, { type: 'sine', from: 500, to: 250, at: at - 0.4 + i * 0.1, length: 0.1, volume: 0.05 })
  },
  snooze: (ctx, at) => tone(ctx, { type: 'sine', from: 300, to: 150, at: at - 0.4, length: 1.2, volume: 0.06 }),
  terror: (ctx, at) => {
    tone(ctx, { type: 'sine', from: 600, to: 180, at: at - 0.5, length: 1.4, volume: 0.06 })
    tone(ctx, { type: 'sine', from: 612, to: 176, at: at - 0.5, length: 1.4, volume: 0.06 })
  },
  drumsolo: (ctx, at) => {
    for (let i = 0; i < 6; i++) noiseHit(ctx, { at: at - 0.5 + i * 0.12, length: 0.12, from: 300, to: 60, volume: 0.35 })
  },
  chistrike: (ctx, at) => {
    for (let i = 0; i < 3; i++) noiseHit(ctx, { at: at - 0.35 + i * 0.16, length: 0.15, from: 900, to: 60, volume: 0.4 })
  },
  rapidflow: (ctx, at) => {
    for (let i = 0; i < 6; i++) noiseHit(ctx, { at: at - 0.35 + i * 0.09, length: 0.1, from: 1200, to: 300, type: 'bandpass', q: 2, volume: 0.3 })
  },
  oneblow: (ctx, at) => noiseHit(ctx, { at, length: 0.5, from: 600, to: 30, volume: 0.6 }),
}

/** A Max Move / G-Max Move (≈2 s): a deep Dynamax charge, its type's sound, then a huge boom. */
export function sfxMaxMove(anim) {
  const ctx = out()
  if (!ctx) return
  const strike = 1.1
  if (anim.id === 'max-guard') {
    tone(ctx, { type: 'triangle', from: 400, to: 1200, length: 0.5, volume: 0.06 })
    tone(ctx, { type: 'sine', from: 1600, to: 1500, at: 0.3, length: 0.8, volume: 0.04 })
    return
  }
  duckMusic(2.4)
  tone(ctx, { type: 'sawtooth', from: 70, to: 200, length: strike, volume: 0.08 })
  noiseHit(ctx, { length: strike, from: 300, to: 1400, volume: 0.2 })
  ;(TYPE_SOUND[anim.type] ?? TYPE_SOUND.normal)(ctx, strike - 0.45, 0.6)
  GMAX_SOUND[anim.gmaxFx]?.(ctx, strike)
  noiseHit(ctx, { at: strike, length: 0.9, from: 5000, to: 50, volume: 0.5 })
  tone(ctx, { type: 'sine', from: 100, to: 30, at: strike, length: 0.8, volume: 0.25 })
}

// ---------- Moves ----------

// a type's own little sound, layered on its moves
const TYPE_SOUND = {
  fire: (ctx, at, len) => noiseHit(ctx, { at, length: len, from: 1400, to: 300, volume: 0.22 }),
  water: (ctx, at, len) => noiseHit(ctx, { at, length: len, from: 600, to: 2600, type: 'bandpass', q: 3, volume: 0.2 }),
  electric: (ctx, at, len) => {
    for (let i = 0; i * 0.07 < len; i++) noiseHit(ctx, { at: at + i * 0.07, length: 0.05, from: 9000, to: 2500, type: 'highpass', volume: 0.13 })
    tone(ctx, { type: 'sawtooth', from: 1200, to: 300, at, length: len, volume: 0.04 })
  },
  grass: (ctx, at, len) => noiseHit(ctx, { at, length: len, from: 3000, to: 6000, type: 'highpass', volume: 0.1 }),
  ice: (ctx, at, len) => {
    for (let i = 0; i < 4; i++) tone(ctx, { type: 'sine', from: 2200 + i * 330, at: at + (i * len) / 4, length: 0.18, volume: 0.035 })
  },
  fighting: (ctx, at) => noiseHit(ctx, { at, length: 0.12, from: 1200, to: 3000, type: 'bandpass', q: 2, volume: 0.14 }),
  poison: (ctx, at, len) => {
    for (let i = 0; i < 4; i++) tone(ctx, { type: 'sine', from: 260 + i * 90, to: 700, at: at + (i * len) / 4, length: 0.1, volume: 0.045 })
  },
  ground: (ctx, at, len) => tone(ctx, { type: 'sine', from: 70, to: 40, at, length: len, volume: 0.12 }),
  flying: (ctx, at, len) => noiseHit(ctx, { at, length: len, from: 500, to: 3500, type: 'bandpass', q: 2, volume: 0.18 }),
  psychic: (ctx, at, len) => {
    tone(ctx, { type: 'sine', from: 500, to: 1100, at, length: len, volume: 0.05 })
    tone(ctx, { type: 'sine', from: 510, to: 1080, at, length: len, volume: 0.05 })
  },
  bug: (ctx, at, len) => {
    for (let i = 0; i * 0.06 < len; i++) tone(ctx, { type: 'square', from: 820 + (i % 2) * 90, at: at + i * 0.06, length: 0.04, volume: 0.025 })
  },
  rock: (ctx, at, len) => noiseHit(ctx, { at: at + len * 0.6, length: 0.25, from: 1200, to: 80, volume: 0.28 }),
  ghost: (ctx, at, len) => {
    tone(ctx, { type: 'sine', from: 420, to: 200, at, length: len, volume: 0.05 })
    tone(ctx, { type: 'sine', from: 432, to: 196, at, length: len, volume: 0.05 })
  },
  dragon: (ctx, at, len) => tone(ctx, { type: 'sawtooth', from: 110, to: 220, at, length: len, volume: 0.07 }),
  dark: (ctx, at, len) => tone(ctx, { type: 'triangle', from: 180, to: 70, at, length: len, volume: 0.09 }),
  steel: (ctx, at) => tone(ctx, { type: 'square', from: 1300, to: 1250, at, length: 0.25, volume: 0.03 }),
  fairy: (ctx, at, len) => tune(ctx, [[88, 1], [91, 1], [96, 2]], { beat: Math.min(0.08, len / 4), type: 'triangle', volume: 0.04, at }),
  normal: (ctx, at, len) => noiseHit(ctx, { at, length: len, from: 700, to: 2400, type: 'bandpass', q: 1.5, volume: 0.12 }),
}

/**
 * A move's own sound (style from lib/moveFx.js): how it travels (a whoosh, a charging ball, a
 * humming beam, crackling lightning, sound waves…), its type's flavour, and how it lands (a punch
 * thud, a claw swish, a crunch, a quake…). The hit itself is sfxHit, when it lands.
 */
export function sfxMove(style) {
  const ctx = out()
  if (!ctx) return
  const strike = style.strike / 1000
  switch (style.travel) {
    case 'lunge':
      noiseHit(ctx, { length: strike, from: 400, to: 3000, type: 'bandpass', q: 1.5, volume: 0.16 })
      break
    case 'orb':
      tone(ctx, { type: 'sine', from: 300, to: 900, length: strike * 0.5, volume: 0.06 })
      noiseHit(ctx, { at: strike * 0.3, length: strike * 0.7, from: 600, to: 3000, type: 'bandpass', q: 2, volume: 0.14 })
      break
    case 'beam':
      tone(ctx, { type: 'sawtooth', from: 220, to: 880, length: strike + 0.2, volume: 0.05 })
      tone(ctx, { type: 'square', from: 1760, to: 1500, length: strike + 0.2, volume: 0.02 })
      break
    case 'bolt':
      noiseHit(ctx, { length: 0.3, from: 9000, to: 1500, type: 'highpass', volume: 0.25 })
      tone(ctx, { type: 'sawtooth', from: 2000, to: 150, length: 0.28, volume: 0.06 })
      break
    case 'rain':
      for (let i = 0; i < 5; i++) tone(ctx, { type: 'sine', from: 1400 - i * 120, to: 300, at: i * strike * 0.12, length: strike * 0.5, volume: 0.03 })
      break
    case 'rise':
      tone(ctx, { type: 'sine', from: 60, to: 140, length: strike, volume: 0.12 })
      noiseHit(ctx, { at: strike * 0.4, length: strike * 0.8, from: 300, to: 1500, volume: 0.22 })
      break
    case 'rings':
      for (let i = 0; i < 4; i++) tone(ctx, { type: style.bit === 'note' ? 'square' : 'sine', from: style.bit === 'note' ? note(72 + i * 4) : 700 - i * 60, at: i * 0.09, length: 0.16, volume: 0.04 })
      break
    case 'self':
      tone(ctx, { type: 'triangle', from: 300, to: 900, length: strike, volume: 0.05 })
      break
    case 'drain':
      tone(ctx, { type: 'sine', from: 900, to: 300, at: strike, length: 0.4, volume: 0.06 })
      break
    default:
  }
  ;(TYPE_SOUND[style.type] ?? TYPE_SOUND.normal)(ctx, style.travel === 'lunge' ? strike * 0.6 : 0.02, Math.max(0.15, strike))
  switch (style.impact) {
    case 'fist':
    case 'foot':
      noiseHit(ctx, { at: strike, length: 0.16, from: 900, to: 60, volume: 0.4 })
      tone(ctx, { type: 'sine', from: 130, to: 50, at: strike, length: 0.18, volume: 0.15 })
      break
    case 'slash':
      for (let i = 0; i < 3; i++) noiseHit(ctx, { at: strike + i * 0.06, length: 0.09, from: 7000, to: 2500, type: 'highpass', volume: 0.2 })
      break
    case 'bite':
      noiseHit(ctx, { at: strike + 0.08, length: 0.12, from: 2500, to: 400, type: 'bandpass', q: 3, volume: 0.32 })
      tone(ctx, { type: 'square', from: 300, to: 120, at: strike + 0.08, length: 0.08, volume: 0.05 })
      break
    case 'multi':
      for (let i = 1; i < Math.min(5, style.hits); i++) noiseHit(ctx, { at: strike + i * 0.16, length: 0.1, from: 2600, to: 300, volume: 0.28 })
      break
    case 'quake':
      noiseHit(ctx, { at: strike, length: 0.6, from: 400, to: 40, volume: 0.45 })
      tone(ctx, { type: 'sine', from: 60, to: 30, at: strike, length: 0.6, volume: 0.2 })
      break
    case 'sparkle':
      for (let i = 0; i < 5; i++) tone(ctx, { type: 'sine', from: 2400 + i * 300, at: strike + i * 0.05, length: 0.15, volume: 0.03 })
      break
    default:
  }
}

// ---------- Catching ----------

/** A Poké Ball is thrown: a whoosh, then it pops open and draws the Pokémon in. */
export function sfxThrow() {
  const ctx = out()
  if (!ctx) return
  noiseHit(ctx, { length: 0.35, from: 900, to: 4000, type: 'bandpass', q: 2, volume: 0.18 })
  tone(ctx, { type: 'square', from: 1800, to: 2600, at: 0.42, length: 0.06, volume: 0.06 })
  tone(ctx, { type: 'triangle', from: 300, to: 1600, at: 0.48, length: 0.35, volume: 0.1 })
}

/** Go! Sending out a Pokémon: the throw's whoosh, the ball clicking open, a bright burst. */
export function sfxSendOut() {
  const ctx = out()
  if (!ctx) return
  noiseHit(ctx, { at: 0.3, length: 0.3, from: 700, to: 3500, type: 'bandpass', q: 2, volume: 0.16 })
  tone(ctx, { type: 'square', from: 2000, at: 0.74, length: 0.04, volume: 0.07 })
  noiseHit(ctx, { at: 0.76, length: 0.3, from: 6000, to: 900, volume: 0.14 })
  tone(ctx, { type: 'triangle', from: 400, to: 1900, at: 0.76, length: 0.28, volume: 0.12 })
  for (const [i, f] of [1568, 2093, 2637].entries()) tone(ctx, { type: 'sine', from: f, at: 0.86 + i * 0.06, length: 0.12, volume: 0.05 })
}

/** The ball wobbles: a soft clunk. */
export function sfxBallShake() {
  const ctx = out()
  if (!ctx) return
  tone(ctx, { type: 'triangle', from: 260, to: 180, length: 0.09, volume: 0.16 })
  noiseHit(ctx, { at: 0.01, length: 0.05, from: 1800, to: 600, volume: 0.1 })
}

/** Gotcha! The click, then a little victory jingle. */
export function sfxCaught() {
  const ctx = out()
  if (!ctx) return
  tone(ctx, { type: 'square', from: 2200, length: 0.03, volume: 0.08 })
  tone(ctx, { type: 'square', from: 1500, at: 0.05, length: 0.03, volume: 0.06 })
  tune(ctx, [[0, 3], [72, 1], [74, 1], [76, 1], [77, 1], [79, 2], [76, 1], [79, 1], [84, 4]], { beat: 0.1, type: 'square', volume: 0.06 })
  tune(ctx, [[0, 3], [60, 2], [64, 2], [67, 2], [60, 1], [72, 4]], { beat: 0.1, type: 'triangle', volume: 0.07 })
}

/** It broke free: the ball bursts open. */
export function sfxBreakFree() {
  const ctx = out()
  if (!ctx) return
  noiseHit(ctx, { length: 0.25, from: 5000, to: 400, volume: 0.2 })
  tone(ctx, { type: 'sawtooth', from: 1400, to: 300, length: 0.25, volume: 0.07 })
}

/** You got an item or money: the classic little "item get" jingle (shorter for prize money). */
export function sfxGift(short = false) {
  const ctx = out()
  if (!ctx) return
  if (short) {
    // coins: two bright pings
    tone(ctx, { type: 'square', from: 1976, length: 0.07, volume: 0.05 })
    tone(ctx, { type: 'square', from: 2637, at: 0.07, length: 0.16, volume: 0.05 })
    return
  }
  tune(ctx, [[72, 1], [76, 1], [79, 1], [84, 2], [79, 1], [84, 3]], { beat: 0.085, type: 'square', volume: 0.055 })
  tune(ctx, [[60, 3], [67, 3], [72, 3]], { beat: 0.085, type: 'triangle', volume: 0.06 })
}

/** Buying at the Poké Mart: the till's clunk, coins dropping in, and a bright "ka-ching!" bell. */
export function sfxBuy() {
  const ctx = out()
  if (!ctx) return
  noiseHit(ctx, { length: 0.08, from: 900, to: 200, volume: 0.25 })
  tone(ctx, { type: 'square', from: 180, to: 120, length: 0.06, volume: 0.05 })
  for (let i = 0; i < 3; i++) tone(ctx, { type: 'square', from: 2200 + i * 330, at: 0.07 + i * 0.06, length: 0.05, volume: 0.035 })
  tone(ctx, { type: 'triangle', from: 1568, at: 0.26, length: 0.55, volume: 0.09 })
  tone(ctx, { type: 'sine', from: 2093, at: 0.26, length: 0.65, volume: 0.07 })
  tone(ctx, { type: 'sine', from: 3136, at: 0.28, length: 0.45, volume: 0.035 })
}

/** Flying to another region (world map): a rising whoosh of wind and a bright wing-flap chime. */
export function sfxFly() {
  const ctx = out()
  if (!ctx) return
  noiseHit(ctx, { length: 1.1, from: 400, to: 2400, type: 'bandpass', q: 1.5, volume: 0.18 })
  for (let i = 0; i < 3; i++) noiseHit(ctx, { at: 0.15 + i * 0.22, length: 0.08, from: 1500, to: 600, type: 'bandpass', volume: 0.1 })
  tune(ctx, [[67, 1], [72, 1], [76, 1], [79, 2]], { at: 0.9, beat: 0.08, type: 'triangle', volume: 0.06 })
}

/** Switching PC tabs: a quick two-step blip. */
export function sfxTab() {
  const ctx = out()
  if (!ctx) return
  tone(ctx, { type: 'square', from: 660, to: 990, length: 0.05, volume: 0.04 })
  tone(ctx, { type: 'square', from: 1320, at: 0.05, length: 0.07, volume: 0.035 })
}

/** Learned a new move: a short bright fanfare. */
export function sfxLearn() {
  const ctx = out()
  if (!ctx) return
  tune(ctx, [[79, 1], [84, 1], [88, 1], [91, 3]], { beat: 0.09, type: 'square', volume: 0.06 })
  tune(ctx, [[67, 3], [72, 3]], { beat: 0.09, type: 'triangle', volume: 0.05 })
}

// ---------- Rotom form effects on the start screen ----------

/** Heat Rotom: a roaring whoosh of fire with crackles. */
export function sfxFire() {
  const ctx = out()
  if (!ctx) return
  noiseHit(ctx, { length: 1.6, from: 600, to: 2600, type: 'lowpass', volume: 0.3 })
  noiseHit(ctx, { at: 0.2, length: 1.8, from: 1200, to: 300, type: 'bandpass', q: 0.8, volume: 0.22 })
  for (let i = 0; i < 14; i++)
    noiseHit(ctx, { at: 0.1 + Math.random() * 2.2, length: 0.04, from: 5000, to: 1500, type: 'highpass', volume: 0.18 })
}

/** Wash Rotom: a big splash, then drips and bubbles. */
export function sfxSplash() {
  const ctx = out()
  if (!ctx) return
  noiseHit(ctx, { length: 0.6, from: 4000, to: 300, type: 'bandpass', q: 1.2, volume: 0.4 })
  noiseHit(ctx, { at: 0.08, length: 0.9, from: 1500, to: 200, type: 'lowpass', volume: 0.25 })
  for (let i = 0; i < 10; i++)
    tone(ctx, { type: 'sine', from: 500 + Math.random() * 700, to: 1400 + Math.random() * 900, at: 0.4 + i * 0.16, length: 0.07, volume: 0.04 })
}

/** Frost Rotom: icy chimes and a creaking freeze. */
export function sfxFreeze() {
  const ctx = out()
  if (!ctx) return
  tone(ctx, { type: 'sawtooth', from: 120, to: 60, length: 1.4, volume: 0.035 })
  noiseHit(ctx, { length: 1.5, from: 9000, to: 4000, type: 'highpass', volume: 0.08 })
  ;[96, 91, 88, 84, 91, 96, 100].forEach((n, i) => tone(ctx, { type: 'sine', from: note(n), at: 0.1 + i * 0.18, length: 0.5, volume: 0.04 }))
}

/** Fan Rotom: a gust of wind. */
export function sfxWind() {
  const ctx = out()
  if (!ctx) return
  noiseHit(ctx, { length: 2.4, from: 300, to: 1800, type: 'bandpass', q: 1.5, volume: 0.32 })
  noiseHit(ctx, { at: 0.6, length: 1.8, from: 1500, to: 400, type: 'bandpass', q: 2, volume: 0.22 })
}

/** Mow Rotom: a mower's motor and rustling leaves. */
export function sfxLeaves() {
  const ctx = out()
  if (!ctx) return
  tone(ctx, { type: 'sawtooth', from: 70, to: 95, length: 1.8, volume: 0.04 })
  for (let i = 0; i < 18; i++)
    noiseHit(ctx, { at: Math.random() * 2.2, length: 0.12, from: 7000, to: 2500, type: 'highpass', volume: 0.12 })
}

// ---------- the League's VS scene and the Hall of Fame ----------

/**
 * The VS scene before a Gym Leader, the Elite Four or a Champion (≈2.6 s, with the scene): your
 * side whips in (Agile: two quick swishes), theirs slams down (Strong: a heavy thud and boom), then
 * the VS stamp hits with a crash and a rising brass stab.
 */
export function sfxVersus() {
  const ctx = out()
  if (!ctx) return
  duckMusic(2.4)
  // your side: Agile
  noiseHit(ctx, { at: 0.05, length: 0.16, from: 1500, to: 6000, type: 'bandpass', q: 2, volume: 0.3 })
  noiseHit(ctx, { at: 0.22, length: 0.14, from: 1800, to: 7000, type: 'bandpass', q: 2, volume: 0.24 })
  // theirs: Strong
  tone(ctx, { type: 'sine', from: 130, to: 42, at: 0.6, length: 0.5, volume: 0.34 })
  noiseHit(ctx, { at: 0.6, length: 0.35, from: 900, to: 80, volume: 0.45 })
  // the VS stamp
  tone(ctx, { type: 'sine', from: 90, to: 38, at: 1.15, length: 0.6, volume: 0.36 })
  noiseHit(ctx, { at: 1.15, length: 0.55, from: 5000, to: 200, volume: 0.42 })
  tune(ctx, [[50, 1], [57, 1], [62, 4]], { beat: 0.09, type: 'sawtooth', volume: 0.06, at: 1.2 })
  tune(ctx, [[74, 1], [81, 1], [86, 4]], { beat: 0.09, type: 'square', volume: 0.035, at: 1.2 })
}

/** Into the Hall of Fame (≈3.5 s): a stately fanfare that climbs to a big, bright chord, with chimes. */
export function sfxHallOfFame() {
  const ctx = out()
  if (!ctx) return
  duckMusic(4)
  tune(ctx, [[67, 2], [67, 1], [67, 1], [72, 4], [76, 2], [74, 1], [72, 1], [79, 8]], { beat: 0.13, volume: 0.07 })
  tune(ctx, [[55, 4], [60, 4], [64, 4], [67, 8]], { beat: 0.13, type: 'triangle', volume: 0.085 })
  tune(ctx, [[43, 8], [48, 4], [36, 8]], { beat: 0.13, type: 'sawtooth', volume: 0.035 })
  ;[91, 96, 100, 103, 108].forEach((n, i) =>
    tone(ctx, { type: 'sine', from: note(n), at: 2.1 + i * 0.09, length: 0.6, volume: 0.045 }),
  )
  noiseHit(ctx, { at: 2.1, length: 1.2, from: 9000, to: 5000, type: 'highpass', volume: 0.08 })
}

/** Armor shattering (Armored Mewtwo, ≈1.6 s): a straining hum, a crack, then a burst of breaking metal. */
export function sfxShatter() {
  const ctx = out()
  if (!ctx) return
  duckMusic(2)
  tone(ctx, { type: 'sawtooth', from: 90, to: 260, length: 0.6, volume: 0.05 })
  noiseHit(ctx, { at: 0.55, length: 0.08, from: 6000, to: 2000, type: 'highpass', volume: 0.35 })
  noiseHit(ctx, { at: 0.62, length: 0.6, from: 9000, to: 1500, type: 'bandpass', q: 1.5, volume: 0.4 })
  tone(ctx, { type: 'sine', from: 70, to: 35, at: 0.62, length: 0.6, volume: 0.3 })
  for (let i = 0; i < 7; i++)
    tone(ctx, { type: 'square', from: 2400 + i * 350, to: 1600, at: 0.68 + i * 0.07, length: 0.09, volume: 0.025 })
  tune(ctx, [[62, 1], [69, 1], [74, 4]], { beat: 0.1, type: 'triangle', volume: 0.06, at: 1.0 })
}
