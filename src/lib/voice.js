import { getAudioContext } from './audio.js'
import { duckMusic } from './music.js'

// Rotom's voice: robotic gibberish, like the animals' chatter in Animal Crossing but electric.
// No real words: as each line types out, every other letter becomes a tiny synthesized
// syllable. The letter picks its note (on a cheerful pentatonic scale) and its vowel sound
// (formant filters), and a ring modulator gives it the robot buzz. Questions rise at the end,
// "!" lines are a little higher, and Rotom's "Bzzt" / "Zzt" come out as a crackly buzz.
// It plays quietly, under the music, clicks and cries.

const VOLUME = 0.75 // the voice's own level (sound effects play at 0.55, cries at 0.28)
const BASE = 520 // Hz: Rotom's middle note
const SCALE = [0, 2, 4, 7, 9, 12] // pentatonic steps, in semitones
const FORMANTS = {
  a: [800, 1250],
  e: [480, 1900],
  i: [320, 2350],
  o: [500, 900],
  u: [360, 780],
  y: [320, 2200],
}
const PLOSIVE = /[bdgkpqt]/i
const HISS = /[cfhsx]/i

let output = null
let line = null // the per-line gain, so a line can be cut off

function voiceOut() {
  const ctx = getAudioContext()
  if (!ctx || ctx.state !== 'running') return null
  if (!output) {
    output = ctx.createGain()
    output.gain.value = VOLUME
    // a limiter evens out the syllables so the voice is loud and clear without distorting
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -14
    limiter.knee.value = 6
    limiter.ratio.value = 8
    limiter.attack.value = 0.002
    limiter.release.value = 0.12
    output.connect(limiter).connect(ctx.destination)
  }
  if (!line) {
    line = ctx.createGain()
    line.connect(output)
  }
  return ctx
}

let noise = null
function noiseBuffer(ctx) {
  if (!noise) {
    noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.2), ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  return noise
}

// the word around position i, and the vowel it sounds like
function wordAt(text, i) {
  let start = i
  let end = i
  while (start > 0 && /[\p{L}\p{N}'’-]/u.test(text[start - 1])) start--
  while (end < text.length && /[\p{L}\p{N}'’-]/u.test(text[end])) end++
  return text.slice(start, end)
}

function vowelFor(text, i) {
  const ch = text[i].toLowerCase()
  if (FORMANTS[ch]) return ch
  // a consonant takes the next vowel in its word (or the one before)
  for (let j = i + 1; j < text.length && /\p{L}/u.test(text[j]); j++) if (FORMANTS[text[j].toLowerCase()]) return text[j].toLowerCase()
  for (let j = i - 1; j >= 0 && /\p{L}/u.test(text[j]); j--) if (FORMANTS[text[j].toLowerCase()]) return text[j].toLowerCase()
  return 'e'
}

// the end of the sentence this letter is in: '?' rises, '!' is excited
function sentenceEnd(text, i) {
  for (let j = i; j < text.length; j++) if (/[.!?…]/.test(text[j])) return { mark: text[j], left: j - i }
  return { mark: '.', left: text.length - i }
}

/**
 * One syllable of Rotom chatter for the letter at `index` of `text` (call it as the letter is
 * typed). `length` is roughly how long until the next syllable, in seconds.
 */
export function rotomSyllable(text, index, length = 0.06) {
  const ch = text?.[index]
  if (!ch || !/[\p{L}\p{N}]/u.test(ch)) return
  const ctx = voiceOut()
  if (!ctx) return
  const t = ctx.currentTime + 0.005
  const dur = Math.max(0.05, Math.min(0.1, length))
  const word = wordAt(text, index)

  // Rotom's electric noises (Bzzt, Zzt, Kzzt, Bzzrt…): a crackly buzz instead of a syllable
  if (/^[BbKk]?[Zz]{2,}[Rr]*[a-zA-Z]?$/.test(word)) {
    const osc = ctx.createOscillator()
    const wobble = ctx.createOscillator()
    const depth = ctx.createGain()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.value = BASE * 0.75
    wobble.type = 'square'
    wobble.frequency.value = 38
    depth.gain.value = 90
    wobble.connect(depth).connect(osc.frequency)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(0.16, t + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.3)
    osc.connect(gain).connect(line)
    osc.start(t)
    wobble.start(t)
    osc.stop(t + dur * 1.3 + 0.02)
    wobble.stop(t + dur * 1.3 + 0.02)
    return
  }

  // the note: each letter has its own step on the scale (so a word always sounds the same)
  const code = ch.toLowerCase().charCodeAt(0)
  let semis = SCALE[code % SCALE.length] - 4
  const { mark, left } = sentenceEnd(text, index)
  if (mark === '?' && left < 8) semis += (8 - left) * 0.9 // questions rise
  if (mark === '!') semis += 2 // excited
  if (ch === ch.toUpperCase() && /\p{L}/u.test(ch)) semis += 1 // a little lift on capitals
  const pitch = BASE * 2 ** (semis / 12)

  // voice: a square wave through two vowel formants…
  const [f1, f2] = FORMANTS[vowelFor(text, index)]
  const osc = ctx.createOscillator()
  osc.type = 'square'
  osc.frequency.setValueAtTime(pitch * 1.12, t)
  osc.frequency.exponentialRampToValueAtTime(pitch, t + 0.025) // a chirpy little glide
  const b1 = ctx.createBiquadFilter()
  const b2 = ctx.createBiquadFilter()
  b1.type = b2.type = 'bandpass'
  b1.frequency.value = f1
  b2.frequency.value = f2
  b1.Q.value = 5
  b2.Q.value = 7
  const mix = ctx.createGain()
  mix.gain.value = 1
  osc.connect(b1).connect(mix)
  osc.connect(b2).connect(mix)

  // …and a ring modulator for the robot buzz
  const ring = ctx.createGain()
  ring.gain.value = 0.55
  const carrier = ctx.createOscillator()
  carrier.type = 'sine'
  carrier.frequency.value = 95
  const carrierDepth = ctx.createGain()
  carrierDepth.gain.value = 0.45
  carrier.connect(carrierDepth).connect(ring.gain)
  mix.connect(ring)

  // envelope: plosives snap, others are soft blips
  // (held for most of the syllable so the chatter flows like speech, not clicks)
  const env = ctx.createGain()
  const attack = PLOSIVE.test(ch) ? 0.003 : 0.01
  env.gain.setValueAtTime(0, t)
  env.gain.linearRampToValueAtTime(0.85, t + attack)
  env.gain.linearRampToValueAtTime(0.6, t + dur * 0.7)
  env.gain.linearRampToValueAtTime(0, t + dur)
  ring.connect(env).connect(line)
  osc.start(t)
  carrier.start(t)
  osc.stop(t + dur + 0.02)
  carrier.stop(t + dur + 0.02)

  // s, sh, f, h, x: a short filtered hiss on top
  if (HISS.test(ch)) {
    const src = ctx.createBufferSource()
    src.buffer = noiseBuffer(ctx)
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 4200
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.06, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035)
    src.connect(hp).connect(g).connect(line)
    src.start(t)
    src.stop(t + 0.05)
  }
}

/** Rotom starts a new line: turn the music down while it chatters. */
export function speak(text) {
  if (!text) return
  stopSpeaking()
  duckMusic(Math.min(10, 0.6 + text.length * 0.03))
}

/** Stop talking: cuts off anything still sounding. */
export function stopSpeaking() {
  if (!line) return
  const ctx = getAudioContext()
  const old = line
  line = null
  try {
    old.gain.setTargetAtTime(0, ctx.currentTime, 0.01)
    setTimeout(() => old.disconnect(), 120)
  } catch {
    // the context may be gone
  }
}
