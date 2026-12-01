// Music, synthesised live with the Web Audio API (no audio files) — pulse/saw/triangle leads,
// bass, arpeggios and noise drums, looping seamlessly.
//
// - "theme": the app's background music, an original 8-bit loop ("Dexly Adventure").
// - "battle:<region>": an original battle loop for each Adventure region, built from that
//   region's style (key, scale, tempo, rhythm, instruments); see BATTLE_STYLES.
// The PC Adventure switches to its region's battle music; everywhere else plays the theme.
import { getAudioContext } from './audio.js'

const SEMITONES = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 }
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12)
const noteFreq = (name) => {
  const [, letter, octave] = name.match(/^([A-G]#?)(\d)$/)
  return hz(12 * (Number(octave) + 1) + SEMITONES[letter])
}

// ---------- The theme ("Dexly Adventure") ----------

const THEME_CHORDS = ['C', 'Am', 'F', 'G', 'C', 'Em', 'F', 'G', 'Am', 'F', 'C', 'G', 'F', 'G', 'C', 'C']
const THEME_CHORD_NOTES = {
  C: ['C', 'E', 'G'],
  Am: ['A', 'C', 'E'],
  F: ['F', 'A', 'C'],
  G: ['G', 'B', 'D'],
  Em: ['E', 'G', 'B'],
}
// Lead melody: "note:eighths", "-" = rest. 8 eighths per bar.
const THEME_MELODY = [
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

function themeSong() {
  const BAR = 8
  const events = []
  THEME_MELODY.forEach((bar, b) => {
    let t = b * BAR
    for (const token of bar.split(' ')) {
      const [n, len] = token.split(':')
      if (n !== '-') events.push({ part: 'lead', t, len: Number(len), f: noteFreq(n) })
      t += Number(len)
    }
  })
  THEME_CHORDS.forEach((chord, b) => {
    const [root, third, fifth] = THEME_CHORD_NOTES[chord]
    for (let i = 0; i < BAR; i++) {
      const t = b * BAR + i
      events.push({ part: 'bass', t, len: 1, f: noteFreq(`${root}${i % 2 ? 3 : 2}`) })
      const tones = [root, third, fifth, third]
      events.push({ part: 'arp', t, len: 0.5, f: noteFreq(`${tones[(i * 2) % 4]}4`) })
      events.push({ part: 'arp', t: t + 0.5, len: 0.5, f: noteFreq(`${tones[(i * 2 + 1) % 4]}4`) })
      if (i === 0 || i === 4) events.push({ part: 'kick', t })
      if (i === 2 || i === 6) events.push({ part: 'snare', t })
      events.push({ part: 'hat', t })
    }
  })
  return {
    bpm: 132,
    loop: THEME_CHORDS.length * BAR,
    events: events.sort((a, b) => a.t - b.t),
    voice: { lead: { wave: 'pulse', duty: 0.25, gain: 0.11 }, bass: { type: 'triangle', gain: 0.22 }, arp: { type: 'square', gain: 0.025 } },
  }
}

// ---------- Region battle music ----------

const SCALES = {
  minor: [0, 2, 3, 5, 7, 8, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  major: [0, 2, 4, 5, 7, 9, 11],
  phrygianDominant: [0, 1, 4, 5, 7, 8, 10],
}

/**
 * Each region's battle style. prog: chord roots as scale degrees (0 = tonic), one per bar;
 * bar: eighths per bar (6 = waltz time); pent: melody uses only these scale steps; bass:
 * pattern; drums: kick / snare positions (eighths) and hats.
 */
export const BATTLE_STYLES = {
  // classic, fast and punchy: minor key, driving octave bass, square lead
  kanto: { key: 'E', scale: 'minor', bpm: 168, prog: [0, 5, 6, 0, 3, 5, 4, 4], lead: { wave: 'pulse', duty: 0.25 }, bass: 'octaves', drums: 'rock', seed: 11 },
  // temples and old towers: pentatonic melody, steady taiko-like toms
  johto: { key: 'D', scale: 'minor', pent: [0, 2, 3, 4, 6], bpm: 156, prog: [0, 6, 5, 6, 0, 3, 4, 0], lead: { wave: 'pulse', duty: 0.125 }, bass: 'roots', drums: 'taiko', seed: 23 },
  // tropical heat: dorian, brassy saw lead, offbeat hats and conga
  hoenn: { key: 'G', scale: 'dorian', bpm: 172, prog: [0, 3, 0, 6, 0, 3, 4, 3], lead: { wave: 'saw' }, bass: 'gallop', drums: 'latin', seed: 37 },
  // icy mountains: harmonic minor, bell arpeggios, steady march
  sinnoh: { key: 'B', scale: 'harmonic', bpm: 152, prog: [0, 5, 3, 4, 0, 5, 1, 4], lead: { wave: 'pulse', duty: 0.5 }, arp: 'bell', bass: 'octaves', drums: 'march', seed: 41 },
  // ancient and untamed: pentatonic flute over heavy drums, no hats
  hisui: { key: 'A', scale: 'minor', pent: [0, 2, 3, 4, 6], bpm: 140, prog: [0, 0, 6, 6, 5, 5, 4, 4], lead: { wave: 'flute' }, bass: 'drone', drums: 'war', seed: 53 },
  // the big city: four-on-the-floor, sixteenth-note bass, saw lead
  unova: { key: 'F#', scale: 'minor', bpm: 176, prog: [0, 5, 2, 6, 0, 5, 3, 4], lead: { wave: 'saw' }, bass: 'sixteenths', drums: 'club', seed: 67 },
  // elegance: a fast waltz in harmonic minor, harpsichord-like arpeggios
  kalos: { key: 'D', scale: 'harmonic', bpm: 150, bar: 6, prog: [0, 3, 4, 0, 5, 3, 4, 4], lead: { wave: 'triangle' }, arp: 'harpsichord', bass: 'waltz', drums: 'waltz', seed: 79 },
  // island battle: bright mixolydian, ukulele strums, shakers and conga
  alola: { key: 'A', scale: 'mixolydian', bpm: 162, prog: [0, 6, 3, 0, 0, 6, 4, 4], lead: { wave: 'pulse', duty: 0.25 }, arp: 'strum', bass: 'gallop', drums: 'island', seed: 83 },
  // stadium rock: dorian, distorted saw bass, big backbeat
  galar: { key: 'D', scale: 'dorian', bpm: 164, prog: [0, 6, 3, 0, 0, 6, 4, 4], lead: { wave: 'saw' }, bass: 'power', drums: 'stadium', seed: 97 },
  // Iberian fire: phrygian dominant, rasgueado strums, handclaps
  paldea: { key: 'E', scale: 'phrygianDominant', bpm: 170, prog: [0, 1, 0, 1, 6, 5, 1, 0], lead: { wave: 'pulse', duty: 0.25 }, arp: 'strum', bass: 'roots', drums: 'clap', seed: 101 },
}

// Small seeded random generator, so each region's tune is always the same.
function seeded(seed) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

// Rhythms for one bar of melody (in eighths), per time signature.
const RHYTHMS = {
  8: [
    [2, 1, 1, 2, 2],
    [1, 1, 1, 1, 2, 2],
    [3, 1, 2, 2],
    [1, 1, 2, 1, 1, 2],
    [2, 2, 1, 1, 2],
    [1, 2, 1, 2, 2],
  ],
  6: [
    [2, 2, 2],
    [3, 1, 2],
    [2, 1, 1, 2],
    [1, 1, 2, 2],
  ],
}

// Drum patterns: positions in the bar (eighths) for kick, snare, hats (and toms).
const DRUMS = {
  rock: { kick: [0, 3, 4], snare: [2, 6], hat: 'eighths' },
  taiko: { tom: [0, 3, 4, 6], snare: [], kick: [0, 4], hat: 'none' },
  latin: { kick: [0, 3, 4, 7], snare: [2, 6], hat: 'offbeat', conga: [1, 5, 7] },
  march: { kick: [0, 4], snare: [2, 6, 7], hat: 'eighths' },
  war: { tom: [0, 2, 3, 4, 6], kick: [0, 4], snare: [], hat: 'none' },
  club: { kick: [0, 2, 4, 6], snare: [2, 6], hat: 'sixteenths' },
  waltz: { kick: [0], snare: [2, 4], hat: 'eighths' },
  island: { kick: [0, 3, 4], snare: [2, 6], hat: 'sixteenths', conga: [3, 5, 7] },
  stadium: { kick: [0, 1, 4, 5], snare: [2, 6], hat: 'eighths', crash: true },
  clap: { kick: [0, 3, 6], snare: [2, 5, 7], hat: 'offbeat' },
}

function battleSong(region) {
  const style = BATTLE_STYLES[region] ?? BATTLE_STYLES.kanto
  const random = seeded(style.seed)
  const BAR = style.bar ?? 8
  const scale = SCALES[style.scale]
  const tonic = 12 * 5 + SEMITONES[style.key] // tonic in octave 4 (MIDI)
  const degree = (d, octave = 0) => {
    const len = scale.length
    const wrapped = ((d % len) + len) % len
    return tonic + scale[wrapped] + 12 * (Math.floor(d / len) + octave)
  }
  const melodySteps = style.pent ?? [0, 1, 2, 3, 4, 5, 6]
  const prog = [...style.prog, ...style.prog] // 16 bars: A, then A with a new melody
  const events = []
  let pos = 7 // melody position, in scale steps above the tonic (an octave up)

  // Melody: motifs from the rhythm set, landing on chord tones on strong beats, moving by step.
  const rhythms = RHYTHMS[BAR]
  const motifs = [0, 1, 2, 3].map(() => rhythms[Math.floor(random() * rhythms.length)])
  prog.forEach((root, b) => {
    // the same motifs come back (phrases), varied in the second half; each half ends on a long note
    const rhythm = b % 8 === 7 ? (BAR === 8 ? [4, 2, 2] : [4, 2]) : motifs[(b + (b >= 8 ? 1 : 0)) % 4]
    let t = b * BAR
    rhythm.forEach((len, i) => {
      const strong = (t - b * BAR) % (BAR === 8 ? 4 : 2) === 0
      if (strong) {
        // jump to the nearest chord tone (root, third or fifth of this bar's chord)
        const chordTones = [root, root + 2, root + 4].map((d) => d + 7)
        pos = chordTones.reduce((best, d) => (Math.abs(d - pos) < Math.abs(best - pos) ? d : best), chordTones[0])
      } else {
        const step = random() < 0.5 ? 1 : random() < 0.6 ? -1 : random() < 0.5 ? 2 : -2
        pos = Math.max(4, Math.min(14, pos + step))
        // pentatonic melodies skip the steps outside their scale
        while (!melodySteps.includes(((pos % 7) + 7) % 7)) pos += step > 0 ? 1 : -1
        pos = Math.max(3, Math.min(15, pos))
      }
      const rest = i === rhythm.length - 1 && b % 4 === 3 && random() < 0.4
      if (!rest) events.push({ part: 'lead', t, len, f: hz(degree(pos)) })
      t += len
    })
  })

  // Harmony, bass and drums.
  const drums = DRUMS[style.drums]
  prog.forEach((root, b) => {
    const chord = [degree(root, -1), degree(root + 2, -1), degree(root + 4, -1)]
    const bassRoot = degree(root, -2)
    for (let i = 0; i < BAR; i++) {
      const t = b * BAR + i
      // bass
      switch (style.bass) {
        case 'octaves':
          events.push({ part: 'bass', t, len: 1, f: hz(bassRoot + (i % 2 ? 12 : 0)) })
          break
        case 'gallop':
          events.push({ part: 'bass', t, len: 0.5, f: hz(bassRoot) })
          if (i % 2) events.push({ part: 'bass', t: t + 0.5, len: 0.5, f: hz(bassRoot + 7) })
          break
        case 'sixteenths':
          events.push({ part: 'bass', t, len: 0.5, f: hz(bassRoot) }, { part: 'bass', t: t + 0.5, len: 0.5, f: hz(bassRoot + (i % 4 === 3 ? 12 : 0)) })
          break
        case 'drone':
          if (i === 0) events.push({ part: 'bass', t, len: BAR, f: hz(bassRoot) })
          break
        case 'waltz':
          if (i % 2 === 0) events.push({ part: 'bass', t, len: 1, f: hz(i === 0 ? bassRoot : bassRoot + 7) })
          break
        case 'power':
          events.push({ part: 'bass', t, len: 1, f: hz(bassRoot) }, { part: 'bass2', t, len: 1, f: hz(bassRoot + 7) })
          break
        default: // roots
          if (i % 2 === 0) events.push({ part: 'bass', t, len: 2, f: hz(bassRoot) })
      }
      // arpeggio / strums
      const arpStyle = style.arp ?? 'arp'
      if (arpStyle === 'strum') {
        if (i % 2 === 0 || random() < 0.3) chord.forEach((f, k) => events.push({ part: 'arp', t: t + k * 0.06, len: 0.6, f: hz(f + 12) }))
      } else if (arpStyle === 'bell') {
        if (i % 2 === 0) events.push({ part: 'bell', t, len: 2, f: hz(chord[(i / 2) % 3] + 24) })
      } else {
        const tones = [chord[0], chord[1], chord[2], chord[1]]
        events.push({ part: 'arp', t, len: 0.5, f: hz(tones[(i * 2) % 4] + 12) }, { part: 'arp', t: t + 0.5, len: 0.5, f: hz(tones[(i * 2 + 1) % 4] + 12) })
      }
      // drums
      if (drums.kick?.includes(i)) events.push({ part: 'kick', t })
      if (drums.snare?.includes(i)) events.push({ part: 'snare', t })
      if (drums.tom?.includes(i)) events.push({ part: 'tom', t })
      if (drums.conga?.includes(i)) events.push({ part: 'conga', t })
      if (drums.hat === 'eighths') events.push({ part: 'hat', t })
      if (drums.hat === 'offbeat' && i % 2) events.push({ part: 'hat', t })
      if (drums.hat === 'sixteenths') events.push({ part: 'hat', t }, { part: 'hat', t: t + 0.5, soft: true })
      if (drums.crash && i === 0 && b % 4 === 0) events.push({ part: 'crash', t })
    }
  })

  const lead = { ...style.lead, gain: style.lead.wave === 'saw' ? (region === 'galar' ? 0.1 : 0.07) : style.lead.wave === 'flute' ? 0.12 : 0.1 }
  return {
    bpm: style.bpm,
    loop: prog.length * BAR,
    events: events.sort((a, b) => a.t - b.t),
    voice: {
      lead,
      bass: { type: style.bass === 'power' ? 'sawtooth' : 'triangle', gain: style.bass === 'power' ? 0.13 : 0.22 },
      arp: { type: style.arp === 'harpsichord' ? 'sawtooth' : 'square', gain: style.arp === 'strum' ? 0.02 : 0.022 },
    },
  }
}

// ---------- Instruments ----------

function pulseWave(ctx, duty) {
  // Fourier series of a pulse wave with the given duty cycle (classic 8-bit lead).
  const n = 32
  const real = new Float32Array(n)
  const imag = new Float32Array(n)
  for (let k = 1; k < n; k++) imag[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty)
  return ctx.createPeriodicWave(real, imag)
}

function makeInstruments(ctx, out, voice) {
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const pulses = {}
  const pulse = (duty) => (pulses[duty] ??= pulseWave(ctx, duty))

  const tone = (when, f, dur, { wave, type, gain, vibrato = 0, filter = null }) => {
    const osc = ctx.createOscillator()
    if (wave) osc.setPeriodicWave(wave)
    else osc.type = type
    osc.frequency.value = f
    let node = osc
    if (vibrato) {
      const lfo = ctx.createOscillator()
      const depth = ctx.createGain()
      lfo.frequency.value = 5.5
      depth.gain.value = f * vibrato
      lfo.connect(depth).connect(osc.frequency)
      lfo.start(when)
      lfo.stop(when + dur + 0.02)
    }
    if (filter) {
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = filter
      node = node.connect(lp)
    }
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, when)
    g.gain.linearRampToValueAtTime(gain, when + 0.005)
    g.gain.setValueAtTime(gain, when + dur * 0.8)
    g.gain.linearRampToValueAtTime(0, when + dur)
    node.connect(g).connect(out)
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

  const drum = (when, from, to, length, gain) => {
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(from, when)
    osc.frequency.exponentialRampToValueAtTime(to, when + length * 0.8)
    const g = ctx.createGain()
    g.gain.setValueAtTime(gain, when)
    g.gain.exponentialRampToValueAtTime(0.0001, when + length)
    osc.connect(g).connect(out)
    osc.start(when)
    osc.stop(when + length + 0.02)
  }

  const lead = voice.lead
  const leadOpts =
    lead.wave === 'pulse'
      ? { wave: pulse(lead.duty ?? 0.25), gain: lead.gain }
      : lead.wave === 'saw'
        ? { type: 'sawtooth', gain: lead.gain, filter: 2400 }
        : lead.wave === 'flute'
          ? { type: 'triangle', gain: lead.gain, vibrato: 0.012 }
          : { type: 'triangle', gain: lead.gain ?? 0.12, vibrato: 0.006 }

  return {
    lead: (when, f, dur) => tone(when, f, dur * 0.92, leadOpts),
    bass: (when, f, dur) => tone(when, f, dur * 0.85, { type: voice.bass.type, gain: voice.bass.gain, filter: voice.bass.type === 'sawtooth' ? 900 : null }),
    bass2: (when, f, dur) => tone(when, f, dur * 0.85, { type: 'sawtooth', gain: voice.bass.gain * 0.7, filter: 900 }),
    arp: (when, f, dur) => tone(when, f, dur * 0.7, { type: voice.arp.type, gain: voice.arp.gain, filter: voice.arp.type === 'sawtooth' ? 3000 : null }),
    bell: (when, f, dur) => tone(when, f, dur, { type: 'sine', gain: 0.05 }),
    kick: (when) => drum(when, 150, 40, 0.15, 0.35),
    tom: (when) => drum(when, 110, 55, 0.3, 0.3),
    conga: (when) => drum(when, 330, 220, 0.12, 0.16),
    snare: (when) => hiss(when, 0.12, { filter: 'bandpass', frequency: 1800, gain: 0.12 }),
    hat: (when, _f, _d, soft) => hiss(when, 0.03, { filter: 'highpass', frequency: 7000, gain: soft ? 0.02 : 0.04 }),
    crash: (when) => hiss(when, 0.8, { filter: 'highpass', frequency: 5000, gain: 0.06 }),
  }
}

// ---------- Songs ----------

const songs = {}
const getSong = (id) => (songs[id] ??= id.startsWith('battle:') ? battleSong(id.slice(7)) : themeSong())

// Schedule every event of `song` between loop positions [from, to) (eighths), from `start` s.
function scheduleRange(song, instruments, start, from, to) {
  const step = 60 / song.bpm / 2
  for (const e of song.events) {
    if (e.t < from || e.t >= to) continue
    const when = start + (e.t - from) * step
    instruments[e.part]?.(when, e.f, (e.len ?? 1) * step, e.soft)
  }
}

/** Render `loops` passes of the theme into an OfflineAudioContext (used for previews). */
export function renderInto(offline, loops = 1, id = 'theme') {
  const song = getSong(id)
  const out = offline.createGain()
  out.gain.value = 0.8
  out.connect(offline.destination)
  const instruments = makeInstruments(offline, out, song.voice)
  const step = 60 / song.bpm / 2
  for (let i = 0; i < loops; i++) scheduleRange(song, instruments, i * song.loop * step, 0, song.loop)
}

// ---------- Live player ----------

const VOLUME = 1.3
const LOOKAHEAD = 0.2 // seconds scheduled ahead
let ctx = null
let master = null
let bus = null // per-song gain, for crossfades
let instruments = null
let current = 'theme'
let song = null
let timer = null
let position = 0 // in eighths, within the loop
let nextTime = 0
let wanted = false

function tick() {
  const step = 60 / song.bpm / 2
  while (nextTime < ctx.currentTime + LOOKAHEAD) {
    scheduleRange(song, instruments, nextTime, position, position + 1)
    nextTime += step
    position = (position + 1) % song.loop
  }
}

function loadSong(id) {
  current = id
  song = getSong(id)
  bus = ctx.createGain()
  bus.gain.value = 1
  bus.connect(master)
  instruments = makeInstruments(ctx, bus, song.voice)
  position = 0
}

function ensureMusic() {
  if (ctx) return
  ctx = getAudioContext()
  if (!ctx) return
  master = ctx.createGain()
  master.gain.value = 0
  // a gentle limiter, so the music can be loud without distorting
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -12
  limiter.knee.value = 8
  limiter.ratio.value = 6
  limiter.attack.value = 0.004
  limiter.release.value = 0.2
  master.connect(limiter).connect(ctx.destination)
  loadSong(current)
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

/**
 * Switch music: 'theme' or a region's battle music (`battle:kanto` …). Crossfades quickly if
 * music is playing; otherwise it's what plays once music starts.
 */
export function playSong(id) {
  if (id === current) return
  if (!ctx || !timer) {
    current = id
    if (ctx) loadSong(id)
    return
  }
  // fade the old song out, start the new one from its beginning
  const old = bus
  old.gain.setTargetAtTime(0, ctx.currentTime, 0.08)
  setTimeout(() => old.disconnect(), 600)
  loadSong(id)
  bus.gain.setValueAtTime(0, ctx.currentTime)
  bus.gain.setTargetAtTime(1, ctx.currentTime + 0.15, 0.1)
  nextTime = ctx.currentTime + 0.15
}

/** Battle music for an Adventure region; `null` goes back to the theme. */
export const setBattleMusic = (region) => playSong(region ? `battle:${region}` : 'theme')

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
export const currentSong = () => current

/** Briefly lower the music (e.g. while a Pokémon cry plays). */
export function duckMusic(seconds = 1.6) {
  if (!ctx || !master || !wanted) return
  const now = ctx.currentTime
  master.gain.cancelScheduledValues(now)
  master.gain.setTargetAtTime(VOLUME * 0.3, now, 0.05)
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
