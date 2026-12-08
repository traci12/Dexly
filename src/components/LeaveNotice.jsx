import useTypewriter from '../hooks/useTypewriter.js'
import { SPRITES } from '../lib/pokeapi.js'
import './LeaveNotice.css'

// Rotom stops you leaving the Adventure in the middle of things: going to another screen ends
// the battle (and what's happening there is lost). Stay — or Proceed anyway. `locked` (the
// Pokémon League): there's no proceeding — only Stay.
export default function LeaveNotice({ text, onStay, onProceed, locked = false }) {
  const rotom = useTypewriter(text, { voice: true })
  return (
    <div className="leave-notice" role="alertdialog" aria-modal="true" aria-labelledby="leave-notice-title">
      <div className="leave-notice__card">
        <img
          className="leave-notice__rotom"
          src={`${SPRITES}/other/showdown/479.gif`}
          alt=""
          crossOrigin="anonymous"
          draggable="false"
        />
        <h2 id="leave-notice-title" className="leave-notice__title">
          Wait! Bzzt!
        </h2>
        <p className="leave-notice__text" aria-live="polite">
          {rotom.shown}
        </p>
        <div className="leave-notice__actions">
          {!locked && (
            <button type="button" className="leave-notice__proceed" onClick={onProceed}>
              Proceed
            </button>
          )}
          <button type="button" className="leave-notice__stay" onClick={onStay} autoFocus>
            Stay
          </button>
        </div>
      </div>
    </div>
  )
}
