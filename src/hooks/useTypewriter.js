import { useEffect, useState } from 'react'

import { sfxBlip } from '../lib/sfx.js'
import { rotomSyllable, speak, stopSpeaking } from '../lib/voice.js'

/**
 * Types `text` out like a game's dialogue box; with `voice`, Rotom chatters along in its robotic
 * gibberish (otherwise an electric blip every other letter). Returns { shown, done, skip } —
 * `skip()` shows the whole text at once (and Rotom stops).
 */
export default function useTypewriter(text, { speed = 30, delay = 150, voice = true } = {}) {
  const [state, setState] = useState({ text, count: 0 })
  // A new text starts again from the first letter.
  const count = state.text === text ? state.count : 0

  useEffect(() => {
    if (!text || count >= text.length) return undefined
    const prev = text[count - 1]
    const wait = count === 0 ? delay : prev === '!' || prev === '…' || prev === '?' ? 140 : speed
    const timer = setTimeout(() => {
      if (count % 2 === 0) {
        // Rotom chatters along as it types (or plain blips when it isn't talking)
        if (voice) rotomSyllable(text, count, (speed * 2) / 1000)
        else if (text[count] !== ' ') sfxBlip()
      }
      setState({ text, count: count + 1 })
    }, wait)
    return () => clearTimeout(timer)
  }, [text, count, speed, delay, voice])

  // Rotom reads each new line aloud; stops when the line goes away.
  useEffect(() => {
    if (!voice || !text) return undefined
    speak(text)
    return () => stopSpeaking()
  }, [text, voice])

  return {
    shown: text ? text.slice(0, count) : '',
    done: Boolean(text) && count >= text.length,
    skip: () => {
      stopSpeaking()
      setState({ text, count: text?.length ?? 0 })
    },
  }
}
