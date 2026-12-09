import { useEffect, useState } from 'react'

import { sfxTab } from '../../lib/sfx.js'

// The PC's views — PC Box (#/pc), Bag (#/bag), Team (#/team), Training (#/training) and Gifts (#/gifts) — as a chunky game-style
// switch: a red tab slides (with a bounce) under the one you pick, its icon pops.
const PC_TABS = [
  ['box', 'PC Box', '#/pc'],
  ['bag', 'Bag', '#/bag'],
  ['team', 'Team', '#/team'],
  ['training', 'Training', '#/training'],
  ['gifts', 'Gifts', '#/gifts'],
]

// Each view's icon: a PC with a Poké Ball on screen, a Bag, three Poké Balls (your team), a gift box
function PCTabIcon({ name }) {
  const ink = '#3b0a10'
  if (name === 'bag')
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <path d="M11 9a5 5 0 0 1 10 0" fill="none" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M5 13c0-2.5 2-4 4.5-4h13c2.5 0 4.5 1.5 4.5 4v11c0 2.5-2 4-4.5 4h-13C7 28 5 26.5 5 24z" fill="#ffd23f" stroke={ink} strokeWidth="2.2" />
        <path d="M5 15h22" stroke={ink} strokeWidth="2" />
        <rect x="12.5" y="13" width="7" height="5" rx="1.5" fill="#e3350d" stroke={ink} strokeWidth="1.8" />
      </svg>
    )
  if (name === 'box')
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <rect x="3" y="4" width="26" height="18" rx="3" fill="#dff3ff" stroke={ink} strokeWidth="2.2" />
        <path d="M11 13a5 5 0 0 1 10 0z" fill="#e3350d" stroke={ink} strokeWidth="1.6" />
        <path d="M11 13a5 5 0 0 0 10 0z" fill="#fff" stroke={ink} strokeWidth="1.6" />
        <circle cx="16" cy="13" r="1.8" fill="#fff" stroke={ink} strokeWidth="1.4" />
        <path d="M12 26h8M16 22v4" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    )
  if (name === 'training')
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <rect x="9" y="14" width="14" height="4" rx="1.5" fill="#ffd23f" stroke={ink} strokeWidth="1.8" />
        <rect x="4" y="8" width="6" height="16" rx="2" fill="#e3350d" stroke={ink} strokeWidth="2.2" />
        <rect x="22" y="8" width="6" height="16" rx="2" fill="#e3350d" stroke={ink} strokeWidth="2.2" />
        <rect x="1.5" y="12" width="3" height="8" rx="1" fill="#fff" stroke={ink} strokeWidth="1.6" />
        <rect x="27.5" y="12" width="3" height="8" rx="1" fill="#fff" stroke={ink} strokeWidth="1.6" />
      </svg>
    )
  if (name === 'team') {
    const ball = (x, y, r) => (
      <g key={`${x}${y}`}>
        <path d={`M${x - r} ${y}a${r} ${r} 0 0 1 ${2 * r} 0z`} fill="#e3350d" stroke={ink} strokeWidth="1.6" />
        <path d={`M${x - r} ${y}a${r} ${r} 0 0 0 ${2 * r} 0z`} fill="#fff" stroke={ink} strokeWidth="1.6" />
        <circle cx={x} cy={y} r={r * 0.32} fill="#fff" stroke={ink} strokeWidth="1.3" />
      </g>
    )
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        {ball(16, 10, 7)}
        {ball(8.5, 22, 6.5)}
        {ball(23.5, 22, 6.5)}
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <rect x="5" y="13" width="22" height="14" rx="2" fill="#ffd23f" stroke={ink} strokeWidth="2.2" />
      <rect x="3" y="9" width="26" height="6" rx="1.5" fill="#e3350d" stroke={ink} strokeWidth="2.2" />
      <path d="M16 9v18" stroke={ink} strokeWidth="2.2" />
      <path d="M16 9c-2-5-8-6-8-3s5 3 8 3zM16 9c2-5 8-6 8-3s-5 3-8 3z" fill="#fff" stroke={ink} strokeWidth="1.8" />
    </svg>
  )
}

// (where the red tab was, so it slides over from there when another view opens)
let lastIndex = 0

/** The PC's tabs; `active`: 'box' | 'bag' | 'team' | 'training' | 'gifts'. */
export default function PCTabs({ active }) {
  const index = Math.max(0, PC_TABS.findIndex(([id]) => id === active))
  const [shown, setShown] = useState(lastIndex)
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(index))
    lastIndex = index
    return () => cancelAnimationFrame(frame)
  }, [index])
  return (
    <nav className="pc-tabs" aria-label="PC" style={{ '--active': shown, '--count': PC_TABS.length }}>
      <span className="pc-tabs__slider" aria-hidden="true" />
      {PC_TABS.map(([id, label, href]) => (
        <a
          key={id}
          href={href}
          aria-current={active === id ? 'page' : undefined}
          className="pc-tab"
          data-sfx="off"
          onClick={() => {
            if (active !== id) sfxTab()
          }}
        >
          <PCTabIcon name={id} />
          <span>{label}</span>
        </a>
      ))}
    </nav>
  )
}
