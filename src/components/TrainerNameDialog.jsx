import { useState } from 'react'
import { sfxClick } from '../lib/sfx.js'
import { GENDERS, throwSprite } from '../lib/trainerProfile.js'
import './TrainerNameDialog.css'

export const NAME_MAX = 12

// "Who are you?" — your Trainer name and look (male, female or neutral), asked before your first
// Adventure and when you change them. `onSave({ name, gender })`; `onClose` (optional) lets you
// cancel when you already have them.
export default function TrainerNameDialog({ current = '', gender: currentGender = '', onSave, onClose = null }) {
  const [name, setName] = useState(current)
  const [gender, setGender] = useState(currentGender)
  const clean = name.trim().replace(/\s+/g, ' ')
  const ready = Boolean(clean && gender)
  const save = (event) => {
    event.preventDefault()
    if (!ready) return
    sfxClick()
    onSave({ name: clean, gender })
  }
  return (
    <div className="trainer-name" role="dialog" aria-modal="true" aria-labelledby="trainer-name-title">
      <form className="trainer-name__card" onSubmit={save}>
        <span
          key={gender || 'none'}
          className="trainer-name__me"
          style={{ backgroundImage: `url(${throwSprite(gender || 'male')})`, opacity: gender ? 1 : 0.35 }}
          aria-hidden="true"
        />
        <h2 id="trainer-name-title" className="trainer-name__title">
          {current && currentGender ? 'Your Trainer profile' : 'Welcome, Trainer!'}
        </h2>
        <p className="trainer-name__text">Who are you? This is how you’ll look and be known on your adventures.</p>
        <div className="trainer-name__genders" role="radiogroup" aria-label="How you look">
          {GENDERS.map((g) => (
            <button
              key={g.id}
              type="button"
              role="radio"
              aria-checked={gender === g.id}
              className={`trainer-name__gender trainer-name__gender--${g.id}${gender === g.id ? ' is-on' : ''}`}
              onClick={() => {
                sfxClick()
                setGender(g.id)
              }}
            >
              <span className="trainer-name__face" style={{ backgroundImage: `url(${throwSprite(g.id)})` }} />
              <span>
                <b aria-hidden="true">{g.symbol}</b> {g.label}
              </span>
            </button>
          ))}
        </div>
        <input
          className="trainer-name__input"
          value={name}
          onChange={(event) => setName(event.target.value.slice(0, NAME_MAX))}
          maxLength={NAME_MAX}
          placeholder="Your name"
          autoComplete="nickname"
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
          <button type="submit" className="trainer-name__go" disabled={!ready}>
            {current && currentGender ? 'Save' : 'Let’s go!'}
          </button>
        </div>
      </form>
    </div>
  )
}
