import { duckMusic } from './music.js'

// Rotom's voice: the device's built-in speech (Web Speech API), pitched up and a little fast so
// it sounds like a chattering little robot. Browsers only allow speech after the first tap;
// a line asked for before that is spoken on the first tap (if it's still the latest).

const synth = typeof window !== 'undefined' ? window.speechSynthesis : null
let voice = null
let pending = null

function chooseVoice() {
  const voices = synth?.getVoices() ?? []
  const english = voices.filter((v) => /^en(-|_|$)/i.test(v.lang))
  // Prefer voices that sound good pitched up; any English voice otherwise.
  const preferred = ['Google US English', 'Samantha', 'Microsoft Aria', 'Karen', 'Google UK English Female']
  voice =
    preferred.map((name) => english.find((v) => v.name.includes(name))).find(Boolean) ??
    english.find((v) => v.localService) ??
    english[0] ??
    null
}

if (synth) {
  chooseVoice()
  synth.addEventListener?.('voiceschanged', chooseVoice)
  const onFirstGesture = () => {
    if (pending) speak(pending)
    window.removeEventListener('pointerdown', onFirstGesture)
    window.removeEventListener('keydown', onFirstGesture)
  }
  window.addEventListener('pointerdown', onFirstGesture)
  window.addEventListener('keydown', onFirstGesture)
}

// Turn the written chatter into something speech can say: electric noises in Rotom's own
// pronunciation, symbols read out, emoji dropped.
export function speakable(text) {
  return text
    .replace(/[⚡▼✕]/g, '')
    .replace(/PokéAPI/g, 'Poké A P I')
    .replace(/×½/g, 'half')
    .replace(/×¼/g, 'a quarter')
    .replace(/×(\d)/g, 'times $1')
    .replace(/\bR(r+)otom/g, 'Rotom')
    .replace(/\bVr+m\b/gi, 'vroom')
    // Rotom's electric noises, said the Rotom way: Bzzt → "bizizit", Zzt → "zizit",
    // Bzzrt → "bizizirit" (the spelling on screen stays the same)
    .replace(/\b([BbKk]?)[Zz]{2,}([Rr]*)(ap|AP|[Tt])?\b/g, (_, lead, r, end = '') => {
      const start = { b: 'bi', k: 'ki' }[lead.toLowerCase()] ?? ''
      if (r) return `${start}zizirit`
      if (/ap/i.test(end)) return `${start}zizap`
      return `${start}zizi${end ? 't' : ''}`
    })
    .replace(/(zi|zit|zap|rit)-(?=\w)/gi, '$1 ')
    .replace(/\s+/g, ' ')
    .trim()
}

const activated = () => navigator.userActivation?.hasBeenActive ?? true

/** Say `text` in Rotom's voice (stops whatever Rotom was saying). */
export function speak(text) {
  if (!synth || !text) return
  if (!activated()) {
    pending = text
    return
  }
  pending = null
  synth.cancel()
  const line = speakable(text)
  const utterance = new SpeechSynthesisUtterance(line)
  if (voice) utterance.voice = voice
  utterance.lang = voice?.lang ?? 'en-US'
  utterance.pitch = 1.9 // little robot
  utterance.rate = 1.12
  utterance.volume = 0.45 // quieter than the music, clicks and cries
  duckMusic(Math.min(12, 1 + line.length / 13))
  synth.speak(utterance)
}

/** Stop talking. */
export function stopSpeaking() {
  pending = null
  synth?.cancel()
}
