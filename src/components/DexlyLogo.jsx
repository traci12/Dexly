import '@fontsource/lilita-one/latin-400.css'
import './DexlyLogo.css'

const TITLE = 'DEXLY'
// Each letter's tilt and lift (in em), for a bouncy hand-set look.
const POSE = [
  { r: -7, y: 0.04 },
  { r: 4, y: -0.06 },
  { r: -3, y: 0.02 },
  { r: 6, y: -0.04 },
  { r: -5, y: 0.05 },
]

/**
 * The game-style DEXLY logo: chunky yellow letters (Lilita One) with a white and a dark
 * outline, a 3D drop, a shine sweeping across, a lightning bolt behind and the
 * "Rotom Edition" ribbon. `size`: 'lg' (start screen, letters drop in), 'md' (list header),
 * 'sm' (detail bar). Rendered as an <h1> when `heading`, otherwise a <span>.
 */
export default function DexlyLogo({ size = 'md', ribbon = true, heading = false }) {
  const Tag = heading ? 'h1' : 'span'
  return (
    <Tag className={`dexly-logo dexly-logo--${size}`} aria-label="Dexly, Rotom Edition">
      <svg className="dexly-logo__bolt" viewBox="0 0 120 200" aria-hidden="true">
        <path d="M70 4 22 112h36L40 196l62-122H62L84 4z" />
      </svg>
      <span className="dexly-logo__word" aria-hidden="true">
        {[...TITLE].map((letter, i) => (
          <span
            key={letter + i}
            className="dexly-logo__letter"
            data-l={letter}
            style={{ '--i': i, '--r': `${POSE[i].r}deg`, '--y': `${POSE[i].y}em` }}
          >
            <span className="dexly-logo__fill">{letter}</span>
          </span>
        ))}
      </span>
      {ribbon && (
        <span className="dexly-logo__ribbon" aria-hidden="true">
          Rotom Edition
        </span>
      )}
    </Tag>
  )
}
