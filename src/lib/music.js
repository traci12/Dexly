// Music, synthesised live with the Web Audio API (no audio files) — pulse/saw/triangle leads,
// bass, arpeggios and noise drums, looping seamlessly.
//
// - "theme": the app's background music, an original 8-bit loop ("Dexly Adventure").
// - "battle:<region>": an original battle loop for each Adventure region, built from that
//   region's style (key, scale, tempo, rhythm, instruments); see BATTLE_STYLES.
// - "gym:<region>", "elite:<region>", "champion:<region>": that region's Gym Leader, Elite Four
//   and Champion battle themes — the same region's sound, but faster and fiercer: a dramatic
//   intro run (played once), a heroic theme in sequences with a harmony line, 16th-note
//   arpeggios, driving bass, a tense bridge and drum fills; see leagueSong.
// - "legendary": "The Legend Awakens", an original battle theme for legendary and mythical Pokémon
//   only — fast and extreme (184 BPM, D minor) with a choir: "Ah!" stabs, held chords and a
//   chanting bridge over racing strings, a pounding bass, brass and relentless drums; see
//   legendarySong.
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

// ---------- Gym, Elite Four and Champion battle themes ----------

// How much fiercer each tier is: faster, darker (harmonic minor from the Elite Four on, unless
// the region has its own exotic scale), a higher key for the Champion.
const TIERS = {
  gym: { bpm: 12, shift: 0, seed: 1 },
  elite: { bpm: 20, shift: 0, seed: 2, dark: true, stabs: true },
  champion: { bpm: 26, shift: 2, seed: 3, dark: true, stabs: true, lead2Always: true },
}

// The sections, as chord roots (scale degrees), one per bar: A (the theme), B (it climbs), a
// 4-bar bridge on the dominant (tension), then a 4-bar turnaround back to A.
const LEAGUE_FORM = {
  A: [0, 5, 6, 0, 0, 5, 3, 4],
  B: [5, 6, 0, 0, 3, 4, 5, 4],
  bridge: [4, 4, 4, 4],
  turn: [5, 6, 4, 4],
}
const LEAGUE_FORM_DARK = {
  A: [0, 5, 3, 4, 0, 5, 1, 4],
  B: [5, 3, 0, 4, 5, 1, 4, 4],
  bridge: [4, 4, 4, 4],
  turn: [5, 1, 4, 4],
}

// Motif rhythms with sixteenths (0.5 = a sixteenth), one bar of 8 eighths each.
const HOT_RHYTHMS = [
  [1, 0.5, 0.5, 1, 1, 2, 2],
  [0.5, 0.5, 1, 0.5, 0.5, 1, 2, 2],
  [1.5, 0.5, 1, 1, 1, 1, 2],
  [1, 1, 0.5, 0.5, 1, 3, 1],
  [2, 1, 1, 1, 0.5, 0.5, 2],
  [0.5, 0.5, 0.5, 0.5, 1, 1, 2, 2],
]

function leagueSong(region, tier) {
  const style = BATTLE_STYLES[region] ?? BATTLE_STYLES.kanto
  const level = TIERS[tier] ?? TIERS.gym
  const random = seeded(style.seed * 7 + level.seed * 131)
  const exotic = ['phrygianDominant', 'harmonic'].includes(style.scale)
  const scale = SCALES[level.dark && !exotic ? 'harmonic' : style.scale === 'major' ? 'mixolydian' : style.scale]
  const tonic = 12 * 5 + SEMITONES[style.key] + level.shift
  const degree = (d, octave = 0) => {
    const len = scale.length
    const wrapped = ((d % len) + len) % len
    return tonic + scale[wrapped] + 12 * (Math.floor(d / len) + octave)
  }
  const melodySteps = style.pent ?? [0, 1, 2, 3, 4, 5, 6]
  const form = level.dark ? LEAGUE_FORM_DARK : LEAGUE_FORM
  const BAR = 8
  const INTRO = 2 // bars, played once
  const body = [...form.A, ...form.A, ...form.B, ...form.bridge, ...form.turn] // 32 bars
  const events = []
  const bar0 = (b) => (INTRO + b) * BAR // where body bar b starts

  // ---- the intro: a falling run in sixteenths, then hits on the dominant with a snare roll
  for (let i = 0; i < 16; i++) {
    const d = 14 - i
    events.push({ part: 'lead', t: i * 0.5, len: 0.5, f: hz(degree(d)) })
    events.push({ part: 'lead2', t: i * 0.5, len: 0.5, f: hz(degree(d - 7)) })
  }
  ;[0, 1.5, 3, 4.5, 6].forEach((t) => {
    const chord = [degree(4, -1), degree(6, -1), degree(8, -1)]
    chord.forEach((f) => events.push({ part: 'stab', t: BAR + t, len: 1, f: hz(f) }))
    events.push({ part: 'bass', t: BAR + t, len: 1, f: hz(degree(4, -2)) })
    events.push({ part: 'kick', t: BAR + t })
  })
  for (let i = 0; i < 8; i++) events.push({ part: 'snare', t: BAR + 4 + i * 0.5, soft: i < 4 })
  events.push({ part: 'tom', t: BAR + 7 }, { part: 'tom', t: BAR + 7.5 })

  // ---- the theme: two motifs (rhythm + step pattern) replayed from each bar's chord — sequences
  const motif = () => {
    const rhythm = HOT_RHYTHMS[Math.floor(random() * HOT_RHYTHMS.length)]
    const steps = rhythm.map((_, i) => (i === 0 ? 0 : [1, -1, 2, -1, 1, -2, 3][Math.floor(random() * 7)]))
    return { rhythm, steps }
  }
  const motifs = [motif(), motif(), motif()]
  let pos = 9
  body.forEach((root, b) => {
    const section = b < 16 ? 'A' : b < 24 ? 'B' : b < 28 ? 'bridge' : 'turn'
    const phraseEnd = b % 4 === 3
    const { rhythm, steps } =
      section === 'bridge' || section === 'turn'
        ? { rhythm: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 1, 1, 2], steps: [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, -2] }
        : phraseEnd
          ? { rhythm: [1, 1, 2, 4], steps: [0, -1, 1, 0] }
          : motifs[(b + (b >= 8 ? 1 : 0)) % (b % 2 ? 2 : 3)]
    // start each bar on the chord tone nearest the last note (so the motif climbs with the chords)
    const tones = [root, root + 2, root + 4].map((d) => d + 7)
    pos = tones.reduce((best, d) => (Math.abs(d - pos) < Math.abs(best - pos) ? d : best), tones[0])
    if (section === 'bridge') pos = 4 + (b - 24) * 2 // the bridge rises bar by bar
    let t = bar0(b)
    rhythm.forEach((len, i) => {
      if (i > 0) {
        pos += steps[i] ?? 0
        while (!melodySteps.includes(((pos % 7) + 7) % 7)) pos += steps[i] >= 0 ? 1 : -1
        pos = Math.max(3, Math.min(16, pos))
      }
      events.push({ part: 'lead', t, len, f: hz(degree(pos)) })
      // a harmony line a third below — in the second A, B and (Champion) everywhere
      if (level.lead2Always || b >= 8) events.push({ part: 'lead2', t, len, f: hz(degree(pos - 2)) })
      t += len
    })
  })

  // ---- harmony, bass, drums
  const drums = DRUMS[style.drums]
  body.forEach((root, b) => {
    const chord = [degree(root, -1), degree(root + 2, -1), degree(root + 4, -1)]
    const bassRoot = degree(root, -2)
    const bridge = b >= 24 && b < 28
    const t0 = bar0(b)
    for (let i = 0; i < BAR; i++) {
      const t = t0 + i
      // driving bass: sixteenths, jumping the octave (the bridge pounds the root)
      const up = !bridge && (i % 4 === 2 || i === 7)
      events.push({ part: 'bass', t, len: 0.5, f: hz(bassRoot + (up ? 12 : 0)) })
      events.push({ part: 'bass', t: t + 0.5, len: 0.5, f: hz(bassRoot + (style.bass === 'power' && i % 2 ? 7 : 0)) })
      // sixteenth-note arpeggios (strums / bells / harpsichord in their regions)
      if (style.arp === 'strum') {
        if (i % 2 === 0 || i === 3 || i === 7) chord.forEach((f, k) => events.push({ part: 'arp', t: t + k * 0.05, len: 0.5, f: hz(f + 12) }))
      } else {
        const tones = [chord[0], chord[1], chord[2], chord[1] + 12]
        events.push({ part: 'arp', t, len: 0.5, f: hz(tones[(i * 2) % 4] + 12) }, { part: 'arp', t: t + 0.5, len: 0.5, f: hz(tones[(i * 2 + 1) % 4] + 12) })
        if (style.arp === 'bell' && i % 4 === 0) events.push({ part: 'bell', t, len: 3, f: hz(chord[0] + 24) })
      }
      // stabs: brassy chord hits on the downbeat and the "and" of 2 (Elite Four, Champion)
      if (level.stabs && (i === 0 || i === 3) && !bridge) chord.forEach((f) => events.push({ part: 'stab', t, len: 0.75, f: hz(f + 12) }))
      if (bridge && i % 2 === 0) chord.forEach((f) => events.push({ part: 'stab', t, len: 0.5, f: hz(f + 12), soft: true }))
      // drums: a heavier backbeat; fills at the end of every 4 bars; a crash on every phrase
      const fill = b % 4 === 3 && i >= 6
      if (!fill) {
        if ([0, 3, 4].includes(i) || (level.dark && i === 6) || drums.kick?.includes(i)) events.push({ part: 'kick', t })
        if (i === 2 || i === 6) events.push({ part: 'snare', t })
        if (drums.tom?.includes(i)) events.push({ part: 'tom', t })
        if (drums.conga?.includes(i)) events.push({ part: 'conga', t })
        events.push({ part: 'hat', t }, { part: 'hat', t: t + 0.5, soft: true })
      } else {
        // a snare roll into the next phrase (with toms for the Elite Four and the Champion)
        if (i === 6)
          for (let k = 0; k < 4; k++) events.push({ part: level.dark && k % 2 ? 'tom' : 'snare', t: t + k * 0.5, soft: k === 0 })
      }
      if (i === 0 && b % 4 === 0) events.push({ part: 'crash', t })
    }
  })

  const leadWave = style.lead.wave
  return {
    bpm: style.bpm + level.bpm,
    loop: (INTRO + body.length) * BAR,
    loopStart: INTRO * BAR, // the intro plays once
    events: events.sort((a, b) => a.t - b.t),
    voice: {
      lead: { ...style.lead, gain: leadWave === 'saw' ? 0.085 : leadWave === 'flute' ? 0.12 : 0.105 },
      lead2: { gain: 0.045 },
      bass: { type: style.bass === 'power' ? 'sawtooth' : 'triangle', gain: style.bass === 'power' ? 0.14 : 0.24 },
      arp: { type: style.arp === 'harpsichord' ? 'sawtooth' : 'square', gain: style.arp === 'strum' ? 0.02 : 0.02 },
    },
  }
}

// ---------- "The Legend Awakens": legendary and mythical battles ----------

// A real legendary battle theme: fast (184 BPM) and extreme, in D minor with the epic i–VI–VII–V
// progression — a choir shouting "Ah!" stabs on the accents and holding the chords, racing string
// sixteenths, a pounding sixteenth bass, a fierce brass lead with runs, a chanting choir bridge over
// pounding toms, and drums that never let up.
const LEGEND_CHORDS = {
  Dm: [62, 65, 69],
  Bb: [58, 62, 65],
  C: [60, 64, 67],
  A: [57, 61, 64],
  F: [53, 57, 60],
  Gm: [55, 58, 62],
}
const LEGEND_FORM = {
  A: ['Dm', 'Bb', 'C', 'A', 'Dm', 'Bb', 'Gm', 'A'],
  B: ['F', 'C', 'Dm', 'Bb', 'Gm', 'Bb', 'C', 'A'],
  bridge: ['Dm', 'Dm', 'Bb', 'A'],
  turn: ['Dm', 'Bb', 'C', 'A'],
}
// The melody, bar by bar ("note:eighths", 0.5 = a sixteenth, "-" = rest)
const LEGEND_A = [
  'D5:1 F5:1 A5:2 G5:1 F5:1 E5:1 F5:1',
  'D5:3 A#4:1 D5:2 F5:2',
  'E5:1 G5:1 C6:2 A#5:1 A5:1 G5:1 A5:1',
  'A5:4 C#6:2 E6:2',
  'D6:1.5 C6:0.5 A5:1 F5:1 D5:2 F5:2',
  'A#5:1.5 A5:0.5 F5:1 D5:1 F5:2 A#5:2',
  'A#5:1 A5:1 G5:1 A#5:1 D6:2 G6:2',
  'E6:1 C#6:1 A5:1 E5:1 A5:4',
]
const LEGEND_B = [
  'A5:3 C6:1 F6:4',
  'E6:3 D6:1 C6:2 G5:2',
  'A5:3 D6:1 F6:4',
  'F6:2 E6:1 D6:1 A#5:4',
  'D6:2 A#5:2 G5:2 A#5:2',
  'D6:2 F6:2 A#6:4',
  'G6:2 E6:2 C6:2 E6:2',
  'C#6:2 E6:2 A6:4',
]
const LEGEND_CHANT = ['D5:2 D5:2 F5:2 E5:2', 'D5:2 C5:2 A4:4', 'A#4:2 D5:2 F5:2 A#5:2', 'A5:4 C#6:4']
const LEGEND_RUN = [
  'D5:0.5 E5:0.5 F5:0.5 G5:0.5 A5:0.5 A#5:0.5 C6:0.5 D6:0.5 E6:0.5 F6:0.5 E6:0.5 D6:0.5 C6:0.5 A#5:0.5 A5:0.5 G5:0.5',
  'F5:0.5 G5:0.5 A5:0.5 A#5:0.5 D6:1 A#5:1 F6:2 D6:2',
  'E5:0.5 F5:0.5 G5:0.5 A5:0.5 A#5:0.5 C6:0.5 D6:0.5 E6:0.5 G6:2 E6:2',
  'C#6:1 E6:1 A6:1 G6:1 F6:1 E6:1 D6:1 C#6:1',
]

function legendarySong() {
  const BAR = 8
  const INTRO = 2 // bars, played once
  const events = []
  const melody = (bars, startBar, part = 'horn') => {
    bars.forEach((bar, b) => {
      let t = (startBar + b) * BAR
      for (const token of bar.split(' ')) {
        const [n, len] = token.split(':')
        if (n !== '-') events.push({ part, t, len: Number(len), f: noteFreq(n) })
        t += Number(len)
      }
    })
  }

  // ---- the intro: the choir swells on D minor over a timpani roll and a rising string run, then
  // four huge hits (choir "Ah!" + brass + timpani) and a snare roll
  for (let i = 0; i < 16; i++) {
    events.push({ part: 'timp', t: i * 0.5, f: hz(38), soft: i < 10 })
    events.push({ part: 'strings', t: i * 0.5, len: 0.5, f: hz(50 + [0, 3, 7, 10, 12, 15, 19, 22][i % 8] + (i >= 8 ? 12 : 0)) })
  }
  LEGEND_CHORDS.Dm.forEach((m) => events.push({ part: 'choir', t: 0, len: 8, f: hz(m) }))
  ;[0, 1.5, 3, 4.5].forEach((t) => {
    LEGEND_CHORDS.A.forEach((m) => events.push({ part: 'choirStab', t: BAR + t, len: 1, f: hz(m + 12) }))
    events.push({ part: 'horn', t: BAR + t, len: 1, f: hz(69) }, { part: 'timp', t: BAR + t, f: hz(45) }, { part: 'kick', t: BAR + t })
  })
  for (let i = 0; i < 6; i++) events.push({ part: 'snare', t: BAR + 5 + i * 0.5, soft: i < 2 })
  events.push({ part: 'crash', t: BAR })

  // ---- the body: A, A (the choir doubles the lead), B (it soars), the chanting bridge, the run
  const body = [...LEGEND_FORM.A, ...LEGEND_FORM.A, ...LEGEND_FORM.B, ...LEGEND_FORM.bridge, ...LEGEND_FORM.turn]
  const start = (b) => (INTRO + b) * BAR
  melody(LEGEND_A, INTRO)
  melody(LEGEND_A, INTRO + 8)
  melody(LEGEND_A, INTRO + 8, 'choirLead')
  melody(LEGEND_B, INTRO + 16)
  melody(LEGEND_B, INTRO + 16, 'choirLead')
  melody(LEGEND_CHANT, INTRO + 24, 'choirLead')
  melody(LEGEND_RUN, INTRO + 28)

  body.forEach((name, b) => {
    const chord = LEGEND_CHORDS[name]
    const t0 = start(b)
    const soaring = b >= 16 && b < 24
    const bridge = b >= 24 && b < 28
    const root = chord[0] - 24
    // the choir: "Ah!" stabs on 1 and the "and" of 2 — and holding the chord in B and the bridge
    if (soaring || bridge) chord.forEach((m) => events.push({ part: 'choir', t: t0, len: BAR, f: hz(m) }))
    if (!bridge) [0, 3].forEach((t) => chord.forEach((m) => events.push({ part: 'choirStab', t: t0 + t, len: 1, f: hz(m + 12) })))
    // the second horn: the chord's top note, punching with the stabs
    if (b >= 8 && !bridge) events.push({ part: 'horn2', t: t0, len: 3, f: hz(chord[2]) }, { part: 'horn2', t: t0 + 3, len: 5, f: hz(chord[1]) })
    // pounding sixteenth bass (root, root, octave, root…); the bridge hammers the root
    for (let i = 0; i < 16; i++) {
      const up = !bridge && (i % 4 === 2 || i === 15)
      events.push({ part: 'bass', t: t0 + i * 0.5, len: 0.5, f: hz(root + (up ? 12 : 0)) })
    }
    // racing strings: sixteenths up and down the chord, high
    if (!bridge) {
      const tones = [chord[0], chord[1], chord[2], chord[0] + 12, chord[2], chord[1], chord[0] + 12, chord[2] + 12]
      for (let i = 0; i < 16; i++) events.push({ part: 'strings', t: t0 + i * 0.5, len: 0.5, f: hz(tones[i % 8] + 12) })
    }
    // timpani on the downbeat (the bridge: every beat)
    events.push({ part: 'timp', t: t0, f: hz(root + 12) })
    if (bridge) for (let i = 2; i < BAR; i += 2) events.push({ part: 'timp', t: t0 + i, f: hz(root + 12), soft: i !== 4 })
    // drums: kick on every beat (double at the end of the bar), snare backbeat, sixteenth hats —
    // the bridge is all toms; a fill every 4 bars; a crash on every phrase
    const fill = b % 4 === 3
    for (let i = 0; i < BAR; i++) {
      const t = t0 + i
      if (bridge) {
        events.push({ part: 'tom', t, soft: i % 2 === 1 })
        if (i % 2 === 0) events.push({ part: 'kick', t })
        continue
      }
      if (fill && i >= 6) {
        for (let k = 0; k < 4; k++) events.push({ part: k % 2 ? 'tom' : 'snare', t: t0 + 6 + k * 0.5 })
        break
      }
      if (i % 2 === 0 || i === 7) events.push({ part: 'kick', t })
      if (i === 2 || i === 6) events.push({ part: 'snare', t })
      events.push({ part: 'hat', t }, { part: 'hat', t: t + 0.5, soft: true })
    }
    if (b % 4 === 0) events.push({ part: 'crash', t: t0 })
  })

  return {
    bpm: 184,
    loop: (INTRO + body.length) * BAR,
    loopStart: INTRO * BAR, // (the intro plays once)
    events: events.sort((a, b) => a.t - b.t),
    voice: {
      lead: { wave: 'triangle', gain: 0.1 },
      bass: { type: 'sawtooth', gain: 0.12 },
      arp: { type: 'square', gain: 0.02 },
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

  const tone = (when, f, dur, { wave, type, gain, vibrato = 0, filter = null, attack = 0.005, detune = 0 }) => {
    const osc = ctx.createOscillator()
    if (wave) osc.setPeriodicWave(wave)
    else osc.type = type
    osc.frequency.value = f
    if (detune) osc.detune.value = detune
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
    g.gain.linearRampToValueAtTime(gain, when + Math.min(attack, dur * 0.5))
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
    // a quieter second lead (harmony a third below)
    lead2: (when, f, dur) => tone(when, f, dur * 0.9, { wave: pulse(0.125), gain: voice.lead2?.gain ?? 0.045 }),
    // brassy chord stabs
    stab: (when, f, dur, soft) => tone(when, f, dur * 0.6, { type: 'sawtooth', gain: soft ? 0.018 : 0.03, filter: 2200 }),
    kick: (when) => drum(when, 150, 40, 0.15, 0.35),
    tom: (when) => drum(when, 110, 55, 0.3, 0.3),
    conga: (when) => drum(when, 330, 220, 0.12, 0.16),
    snare: (when, _f, _d, soft) => hiss(when, 0.12, { filter: 'bandpass', frequency: 1800, gain: soft ? 0.06 : 0.12 }),
    hat: (when, _f, _d, soft) => hiss(when, 0.03, { filter: 'highpass', frequency: 7000, gain: soft ? 0.02 : 0.04 }),
    crash: (when) => hiss(when, 0.8, { filter: 'highpass', frequency: 5000, gain: 0.06 }),
    // the legendary theme's instruments: a choir (detuned, slow to swell), horns, timpani, a harp
    choir: (when, f, dur) => {
      for (const cents of [-10, 0, 10])
        tone(when, f, dur, { type: cents ? 'sawtooth' : 'triangle', gain: cents ? 0.008 : 0.022, filter: 1500, attack: 0.18, vibrato: 0.005, detune: cents })
    },
    // a choir shouting "Ah!": quick to swell, quick to stop
    choirStab: (when, f, dur) => {
      for (const cents of [-12, 0, 12])
        tone(when, f, dur * 0.7, { type: cents ? 'sawtooth' : 'triangle', gain: cents ? 0.011 : 0.03, filter: 1800, attack: 0.03, vibrato: 0.004, detune: cents })
    },
    choirLead: (when, f, dur) => {
      tone(when, f, dur * 0.95, { type: 'triangle', gain: 0.045, attack: 0.05, vibrato: 0.008 })
      tone(when, f, dur * 0.95, { type: 'sawtooth', gain: 0.008, filter: 1500, attack: 0.05, detune: 8 })
    },
    horn: (when, f, dur) => {
      tone(when, f, dur * 0.9, { type: 'sawtooth', gain: 0.078, filter: 2200, attack: 0.02, vibrato: 0.004 })
      tone(when, f / 2, dur * 0.9, { type: 'square', gain: 0.022, filter: 1400, attack: 0.02 })
    },
    strings: (when, f, dur) => tone(when, f, dur * 0.8, { type: 'sawtooth', gain: 0.014, filter: 3200 }),
    horn2: (when, f, dur) => tone(when, f, dur * 0.9, { type: 'sawtooth', gain: 0.028, filter: 1200, attack: 0.08 }),
    timp: (when, f, _d, soft) => drum(when, (f ?? 80) * 1.15, f ?? 80, 0.6, soft ? 0.12 : 0.2),
    harp: (when, f, dur) => tone(when, f, Math.min(dur, 0.35), { type: 'sine', gain: 0.03 }),
  }
}

// ---------- Songs ----------

const songs = {}
const getSong = (id) => {
  if (songs[id]) return songs[id]
  const [kind, region] = id.split(':')
  songs[id] =
    kind === 'battle'
      ? battleSong(region)
      : TIERS[kind]
        ? leagueSong(region, kind)
        : kind === 'legendary'
          ? legendarySong()
          : themeSong()
  return songs[id]
}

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
    position += 1
    if (position >= song.loop) position = song.loopStart ?? 0 // (an intro plays only once)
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
 * Switch music: 'theme', a region's battle music (`battle:kanto` …) or its Gym, Elite Four or
 * Champion theme (`gym:kanto`, `elite:kanto`, `champion:kanto`). Crossfades quickly if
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

/** A League battle's theme: `kind` 'gym' | 'elite' | 'champion' in `region`. */
export const setLeagueMusic = (region, kind) => playSong(`${kind}:${region}`)

/** "The Legend Awakens": for battles with legendary and mythical Pokémon only. */
export const setLegendaryMusic = () => playSong('legendary')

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
