import { useEffect, useState } from 'react'

import { readPref, writePref } from '../lib/prefs.js'
import { startMusic, stopMusic } from '../lib/music.js'
import Icon from './Icon.jsx'

// Floating ♪ button. Music is on by default and starts on the first tap anywhere
// (browsers don't allow sound before the user interacts). The choice is remembered.
export default function MusicButton() {
  const [on, setOn] = useState(() => readPref('music', true))

  useEffect(() => {
    if (!on) return undefined
    const begin = () => startMusic()
    window.addEventListener('pointerdown', begin, { once: true })
    window.addEventListener('keydown', begin, { once: true })
    return () => {
      window.removeEventListener('pointerdown', begin)
      window.removeEventListener('keydown', begin)
    }
  }, [on])

  const toggle = (event) => {
    event.stopPropagation()
    const next = !on
    setOn(next)
    writePref('music', next)
    if (next) startMusic()
    else stopMusic()
  }

  return (
    <button
      type="button"
      className={`music-btn${on ? ' is-on' : ''}`}
      onClick={toggle}
      onPointerDown={(event) => event.stopPropagation()}
      aria-pressed={on}
      aria-label={on ? 'Turn music off' : 'Turn music on'}
      title={on ? 'Music on' : 'Music off'}
    >
      <Icon name={on ? 'music' : 'musicOff'} size={20} />
    </button>
  )
}
