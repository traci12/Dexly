import { useState } from 'react'
import throwStrip from '../assets/throw.png'
import { sfxClick } from '../lib/sfx.js'
import './TrainerNameDialog.css'

export const NAME_MAX = 12

// "What's your name?" — asked before your first Adventure (and when you tap your name to change it).
// `onSave(name)`; `onClose` (optional) lets you cancel when you already have a name.
export default function TrainerNameDialog({ current = '', onSave, onClose = null }) {
  const [name, setName] = useState(current)
  const clean = name.trim().replace(/\s+/g, ' ')
  const save = (event) => {
    event.preventDefault()
    if (!clean) return
    sfxClick()
    onSave(clean)
  }
  return (
    <div className="trainer-name" role="dialog" aria-modal="true" aria-labelledby="trainer-name-title">
      <form className="trainer-name__card" onSubmit={save}>
        <span className="trainer-name__me" style={{ backgroundImage: `url(${throwStrip})` }} aria-hidden="true" />
        <h2 id="trainer-name-title" className="trainer-name__title">
          {current ? 'Change your name?' : 'Welcome, Trainer!'}
        </h2>
        <p className="trainer-name__text">What’s your name? It’s how you’ll be known on your adventures.</p>
        <input
          className="trainer-name__input"
          value={name}
          onChange={(event) => setName(event.target.value.slice(0, NAME_MAX))}
          maxLength={NAME_MAX}
          placeholder="Your name"
          autoComplete="nickname"
          autoFocus
          aria-label="Your Trainer name"
        />
        <span className="trainer-name__count">
          {clean.length}/{NAME_MAX}
        </span>
        <div className="trainer-name__actions">
          {onClose && (
            <button type="button" className="trainer-name__cancel" onClick={onClose}>
              Cancel
            </button>
          )}
          <button type="submit" className="trainer-name__go" disabled={!clean}>
            {current ? 'Save' : 'Let’s go!'}
          </button>
        </div>
      </form>
    </div>
  )
}
