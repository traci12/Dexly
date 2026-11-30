import { useEffect, useRef, useState } from 'react'

import { buzzPhone } from '../lib/buzz.js'
import { SPRITES } from '../lib/pokeapi.js'
import { sfxBlip, sfxZap } from '../lib/sfx.js'
import { applyUpdate, onUpdateReady } from '../lib/update.js'
import { speak } from '../lib/voice.js'
import './UpdateNotice.css'

const LINE = 'Bzzt! Zzt-zzt! A new Dexly update just arrived! I’ll fetch it for you… ⚡'
const UPDATING = 'Bzzzzzt! Updating Dexly… zzt!'

/**
 * When a new version of the app is ready, Rotom pops up from the bottom of the screen and
 * tells you in a game-style dialogue box, then installs it and restarts the app after a short
 * countdown (`seconds`), or straight away with "Update now". "Later" hides it until the next
 * time the app opens.
 */
export default function UpdateNotice({ seconds = 8 }) {
  const [state, setState] = useState('hidden') // hidden | talking | asking | updating
  const [text, setText] = useState('')
  const [left, setLeft] = useState(seconds)
  const secondsRef = useRef(seconds)

  useEffect(() => {
    secondsRef.current = seconds
  }, [seconds])

  // Appear when an update is ready.
  useEffect(
    () =>
      onUpdateReady(() => {
        setState((current) => (current === 'hidden' ? 'talking' : current))
      }),
    [],
  )

  // Type Rotom's line out, with electric blips.
  useEffect(() => {
    if (state !== 'talking' && state !== 'updating') return undefined
    const line = state === 'updating' ? UPDATING : LINE
    if (state === 'talking') {
      sfxZap(1)
      buzzPhone([30, 40, 30])
    }
    speak(line)
    let i = 0
    let timer = null
    const step = () => {
      i += 1
      setText(line.slice(0, i))
      if (i % 2 === 1 && line[i - 1] !== ' ') sfxBlip()
      if (i < line.length) timer = setTimeout(step, line[i - 1] === '!' || line[i - 1] === '…' ? 150 : 32)
      else if (state === 'talking') {
        setLeft(secondsRef.current)
        setState('asking')
      } else timer = setTimeout(applyUpdate, 500)
    }
    timer = setTimeout(step, 350)
    return () => clearTimeout(timer)
  }, [state])

  // Countdown, then update on its own.
  useEffect(() => {
    if (state !== 'asking') return undefined
    if (left <= 0) {
      const timer = setTimeout(() => setState('updating'), 0)
      return () => clearTimeout(timer)
    }
    const timer = setTimeout(() => setLeft((n) => n - 1), 1000)
    return () => clearTimeout(timer)
  }, [state, left])

  if (state === 'hidden') return null

  return (
    <div className={`update-notice is-${state}`} role="alertdialog" aria-live="assertive" aria-label="Update available">
      <img
        className="update-notice__rotom"
        src={`${SPRITES}/other/showdown/479.gif`}
        alt=""
        width="105"
        height="70"
        crossOrigin="anonymous"
        draggable="false"
      />
      <div className="update-notice__box">
        <span className="update-notice__name">Rotom</span>
        <p className="update-notice__text">{text}</p>
        {state === 'asking' && (
          <div className="update-notice__actions">
            <button type="button" className="update-notice__go" onClick={() => setState('updating')}>
              Update now ({left})
            </button>
            <button type="button" className="update-notice__later" onClick={() => setState('hidden')}>
              Later
            </button>
          </div>
        )}
        {state === 'updating' && <span className="update-notice__bar" aria-hidden="true" />}
      </div>
    </div>
  )
}
