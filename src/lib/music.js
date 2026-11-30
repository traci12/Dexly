// Background music: an original 8-bit style loop ("Dexly Adventure"), synthesised live with
// the Web Audio API — pulse-wave lead, triangle bass, square arpeggio and noise drums.
// No audio file needed, and it loops seamlessly.
import { getAudioContext } from './audio.js'

const BPM = 132
const STEP = 60 / BPM / 2 // one eighth note, in seconds
const BAR = 8 // eighths per bar

// Chords, one per bar (16 bars).
const CHORDS = ['C', 'Am', 'F', 'G', 'C', 'Em', 'F', 'G', 'Am', 'F', 'C', 'G', 'F', 'G', 'C', 'C']
const CHORD_NOTES = {
  C: ['C', 'E', 'G'],
  Am: ['A', 'C', 'E'],
  F: ['F', 'A', 'C'],
  G: ['G', 'B', 'D'],
  Em: ['E', 'G', 'B'],
}

// Lead melody: "note:eighths", "-" = rest. 8 eighths per bar.
const MELODY = [
  'C5:2 E5:1 G5:1 C6:2 B5:1 G5:1',
  'A5:3 G5:1 E5:2 C5:2',
  'F5:2 A5:1 C6:1 D6:2 C6:1 A5:1',
  'G5:4 D5:2 B4:2',
  'C5:2 E5:1 G5:1 C6:2 D6:1 E6:1',
  'D6:2 B5:2 G5:2 E5:2',
  'F5:1 G5:1 A5:2 C6:2 A5:2',
  'G5:6 -:2',
  'E6:2 D6:1 C6:1 B5:2 A5:2',
  'C6:2 A5:1 F5:1 A5:2 C6:2',
  'G5:2 E5:1 G5:1 C6:3 -:1',
  'B5:2 A5:1 B5:1 D6:4',
  'C6:2 A5:2 F5:2 A5:2',
  'B5:2 D6:2 G6:2 F6:1 D6:1',
  'E6:4 D6:2 C6:2',
  'C6:4 -:4',
]

const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const freq = (name) => {
  const [, letter, octave] = name.match(/^([A-G])(\d)$/)
  const midi = 12 * (Number(octave) + 1) + SEMITONES[letter]
  return 440 * 2 ** ((midi - 69) / 12)
}

// Flatten the song into timed events (in eighths from the start of the loop).
function buildSong() {
  const events = []
  MELODY.forEach((bar, b) => {
    let t = b * BAR
    for (const token of bar.split(' ')) {
      const [note, len] = token.split(':')
      if (note !== '-') events.push({ part: 'lead', t, len: Number(len), f: freq(note) })
      t += Number(len)
    }
  })
  CHORDS.forEach((chord, b) => {
    const [root, third, fifth] = CHORD_NOTES[chord]
    for (let i = 0; i < BAR; i++) {
      const t = b * BAR + i
      // Bass: root, bouncing between octaves.
      events.push({ part: 'bass', t, len: 1, f: freq(`${root}${i % 2 ? 3 : 2}`) })
      // Arpeggio: chord tones in sixteenths, quiet.
      const tones = [root, third, fifth, third]
      events.push({ part: 'arp', t, len: 0.5, f: freq(`${tones[(i * 2) % 4]}4`) })
      events.push({ part: 'arp', t: t + 0.5, len: 0.5, f: freq(`${tones[(i * 2 + 1) % 4]}4`) })
      // Drums: kick on 1 & 3, snare on 2 & 4, hats on every eighth.
      if (i === 0 || i === 4) events.push({ part: 'kick', t })
      if (i === 2 || i === 6) events.push({ part: 'snare', t })
      events.push({ part: 'hat', t })
    }
  })
  return events.sort((a, b) => a.t - b.t)
}

const SONG = buildSong()
const LOOP_EIGHTHS = CHORDS.length * BAR

// ---------- Instruments ----------

function pulseWave(ctx, duty) {
  // Fourier series of a pulse wave with the given duty cycle (classic 8-bit lead).
  const n = 32
  const real = new Float32Array(n)
  const imag = new Float32Array(n)
  for (let k = 1; k < n; k++) imag[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty)
  return ctx.createPeriodicWave(real, imag)
}

function makeInstruments(ctx, out) {
  const lead = pulseWave(ctx, 0.25)
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1

  const tone = (when, f, dur, { wave, type, gain }) => {
    const osc = ctx.createOscillator()
    if (wave) osc.setPeriodicWave(wave)
    else osc.type = type
    osc.frequency.value = f
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, when)
    g.gain.linearRampToValueAtTime(gain, when + 0.005)
    g.gain.setValueAtTime(gain, when + dur * 0.8)
    g.gain.linearRampToValueAtTime(0, when + dur)
    osc.connect(g).connect(out)
    osc.start(when)
    osc.stop(when + dur + 0.02)
  }

  const hiss = (when, dur, { filter, frequency, gain }) => {
    const src = ctx.createBufferSource()
    src.buffer = noise
    const f = ctx.createBiquadFilter()
    f.type = filter
    f.frequency.value = frequency
    const g = ctx.createGain()
    g.gain.setValueAtTime(gain, when)
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur)
    src.connect(f).connect(g).connect(out)
    src.start(when)
    src.stop(when + dur + 0.02)
  }

  return {
    lead: (when, f, dur) => tone(when, f, dur * 0.92, { wave: lead, gain: 0.11 }),
    bass: (when, f, dur) => tone(when, f, dur * 0.85, { type: 'triangle', gain: 0.22 }),
    arp: (when, f, dur) => tone(when, f, dur * 0.7, { type: 'square', gain: 0.025 }),
    kick: (when) => {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(150, when)
      osc.frequency.exponentialRampToValueAtTime(40, when + 0.12)
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.35, when)
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.15)
      osc.connect(g).connect(out)
      osc.start(when)
      osc.stop(when + 0.16)
    },
    snare: (when) => hiss(when, 0.12, { filter: 'bandpass', frequency: 1800, gain: 0.12 }),
    hat: (when) => hiss(when, 0.03, { filter: 'highpass', frequency: 7000, gain: 0.04 }),
  }
}

// Schedule every event between loop positions [from, to) (in eighths), starting at `start` seconds.
function scheduleRange(instruments, start, from, to) {
  for (const e of SONG) {
    if (e.t < from || e.t >= to) continue
    const when = start + (e.t - from) * STEP
    const dur = (e.len ?? 1) * STEP
    instruments[e.part](when, e.f, dur)
  }
}

/** Render `loops` passes of the song into an OfflineAudioContext (used for previews). */
export function renderInto(ctx, loops = 1) {
  const master = ctx.createGain()
  master.gain.value = 0.8
  master.connect(ctx.destination)
  const instruments = makeInstruments(ctx, master)
  for (let i = 0; i < loops; i++) scheduleRange(instruments, i * LOOP_EIGHTHS * STEP, 0, LOOP_EIGHTHS)
}

// ---------- Live player ----------

const VOLUME = 0.35
const LOOKAHEAD = 0.2 // seconds scheduled ahead
let ctx = null
let master = null
let instruments = null
let timer = null
let position = 0 // in eighths, within the loop
let nextTime = 0
let wanted = false

function tick() {
  while (nextTime < ctx.currentTime + LOOKAHEAD) {
    scheduleRange(instruments, nextTime, position, position + 1)
    nextTime += STEP
    position = (position + 1) % LOOP_EIGHTHS
  }
}

function ensureMusic() {
  if (ctx) return
  ctx = getAudioContext()
  if (!ctx) return
  master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)
  instruments = makeInstruments(ctx, master)
}

function startTimer() {
  if (timer || !wanted || document.visibilityState !== 'visible' || ctx.state !== 'running') return
  nextTime = ctx.currentTime + 0.05
  timer = setInterval(tick, 50)
  tick()
}

function stopTimer() {
  clearInterval(timer)
  timer = null
}

/** Start (or resume) the music. Must be called from a user gesture the first time. */
export async function startMusic() {
  wanted = true
  ensureMusic()
  if (!ctx) return false
  try {
    await ctx.resume()
  } catch {
    return false
  }
  if (!wanted) return false
  master.gain.cancelScheduledValues(ctx.currentTime)
  master.gain.setTargetAtTime(VOLUME, ctx.currentTime, 0.05)
  startTimer()
  return ctx.state === 'running'
}

/** Stop the music (the audio context keeps running so cries still play). */
export function stopMusic() {
  wanted = false
  stopTimer()
  if (ctx && master) {
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.03)
  }
}

export const isMusicPlaying = () => Boolean(timer) && ctx?.state === 'running'

/** Briefly lower the music (e.g. while a Pokémon cry plays). */
export function duckMusic(seconds = 1.6) {
  if (!ctx || !master || !wanted) return
  const now = ctx.currentTime
  master.gain.cancelScheduledValues(now)
  master.gain.setTargetAtTime(VOLUME * 0.25, now, 0.05)
  master.gain.setTargetAtTime(VOLUME, now + seconds, 0.3)
}

// Stop scheduling while the tab is hidden (the shared context is suspended then); pick up again
// when it's back.
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return
    if (document.visibilityState === 'hidden') stopTimer()
    else if (wanted) startMusic()
  })
}
