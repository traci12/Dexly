import { duckMusic } from './music.js'
import { stopSpeaking } from './voice.js'

// Answering out loud: the browser's speech recognition (Chrome, Edge, Safari). The browser asks
// for microphone permission the first time.
const Recognition =
  typeof window !== 'undefined' ? (window.SpeechRecognition ?? window.webkitSpeechRecognition) : null

export const canListen = Boolean(Recognition)

/**
 * Listen for one answer. Calls onResult([transcripts…]) with the alternatives heard, or
 * onError(code) ('not-allowed', 'no-speech', …). Returns a function that stops listening.
 */
export function listenOnce({ onResult, onError, onEnd }) {
  if (!Recognition) {
    onError?.('unsupported')
    return () => {}
  }
  stopSpeaking() // don't let the microphone hear Rotom
  duckMusic(7)
  const recognition = new Recognition()
  recognition.lang = 'en-US'
  recognition.interimResults = false
  recognition.maxAlternatives = 5
  recognition.onresult = (event) => onResult?.([...event.results[0]].map((alt) => alt.transcript))
  recognition.onerror = (event) => onError?.(event.error)
  recognition.onend = () => onEnd?.()
  try {
    recognition.start()
  } catch {
    onError?.('busy')
  }
  return () => recognition.abort()
}

const normal = (text) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '')

function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const temp = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1))
      prev = temp
    }
  }
  return row[b.length]
}

/**
 * Which of `options` (names) best matches what was heard, or null if none is close enough.
 * Speech often mishears Pokémon names, so it's forgiving: exact, contained, or a few letters off.
 */
export function matchAnswer(heard, options) {
  let best = null
  for (const transcript of heard) {
    const said = normal(transcript)
    if (!said) continue
    for (const option of options) {
      const name = normal(option)
      let score
      if (said === name) score = 0
      else if (said.includes(name) || (said.length >= 4 && name.includes(said))) score = 0.15
      else score = distance(said, name) / Math.max(said.length, name.length)
      if (!best || score < best.score) best = { option, score }
    }
  }
  return best && best.score <= 0.4 ? best.option : null
}
