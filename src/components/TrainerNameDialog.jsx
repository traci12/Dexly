import { useState } from 'react'
import { sfxClick } from '../lib/sfx.js'
import { GENDERS, hasGender, throwSprite, trainerArt } from '../lib/trainerProfile.js'
import './TrainerNameDialog.css'

export const NAME_MAX = 12

// "Who are you?" — your Trainer name and whether you're male or female, asked before your first
// Adventure (or, with your name already set, just your gender). `lockName`: your name shows, but
// can't be changed (it's set once). `onSave({ name, gender })`; `onClose` (optional) lets you cancel.
export default function TrainerNameDialog({ current = '', gender: currentGender = '', onSave, onClose = null, lockName = false }) {
  const [name, setName] = useState(current)
  const [gender, setGender] = useState(hasGender(currentGender) ? currentGender : '')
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
          {lockName ? (hasGender(currentGender) ? 'Change your gender' : 'Are you a boy or a girl?') : 'Welcome, Trainer!'}
        </h2>
        <p className="trainer-name__text">
          {lockName
            ? 'This is how you’ll look on your adventures.'
            : 'What’s your name — and are you a boy or a girl? Your name can’t be changed later.'}
        </p>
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
              <img className="trainer-name__art" src={trainerArt(g.id)} alt="" draggable="false" />
              <span>
                <b aria-hidden="true">{g.symbol}</b> {g.label}
              </span>
            </button>
          ))}
        </div>
        {lockName ? (
          <span className="trainer-name__locked" title="Your name can’t be changed">
            <span aria-hidden="true">🔒</span> {current}
          </span>
        ) : (
          <>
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
          </>
        )}
        <div className="trainer-name__actions">
          {onClose && (
            <button type="button" className="trainer-name__cancel" onClick={onClose}>
              Cancel
            </button>
          )}
          <button type="submit" className="trainer-name__go" disabled={!ready}>
            {lockName && hasGender(currentGender) ? 'Save' : 'Let’s go!'}
          </button>
        </div>
      </form>
    </div>
  )
}
