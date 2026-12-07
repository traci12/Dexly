import { itemSprite } from '../lib/bag.js'
import { throwSprite } from '../lib/trainerProfile.js'
import './SendOutEffect.css'

// Sending out your Pokémon: you (from behind) wind up and throw its Poké Ball, which arcs onto the
// field and bursts open in a flash — the Pokémon pops out of the light (`.field__partner.is-sending`).
// The 5-frame throw is `src/assets/throw-<male|female|neutral>.png` (256 × 216 per frame), by `gender`.
export default function SendOutEffect({ playKey, ball = 'poke-ball', gender = 'male' }) {
  return (
    <div key={playKey} className="send-out" aria-hidden="true">
      <div className="send-out__trainer" style={{ backgroundImage: `url(${throwSprite(gender)})` }} />
      <img className="send-out__ball" src={itemSprite(ball)} alt="" />
      <span className="send-out__flash" />
      <span className="send-out__ring" />
      {Array.from({ length: 8 }, (_, i) => (
        <span key={i} className="send-out__spark" style={{ '--a': `${i * 45}deg` }} />
      ))}
    </div>
  )
}

// You, waiting on your platform before a battle (the throw's first frame), breathing.
export function TrainerStanding({ gender = 'male', onClick = null, label = '' }) {
  return (
    <span
      className={`field__me${onClick ? ' is-tappable' : ''}`}
      style={{ backgroundImage: `url(${throwSprite(gender)})` }}
      role={onClick ? 'button' : undefined}
      aria-label={label || undefined}
      onClick={onClick ?? undefined}
    />
  )
}
