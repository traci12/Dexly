import { useEffect, useState } from 'react'

import { useFriends } from '../../lib/friends.js'
import { sfxTab } from '../../lib/sfx.js'

// The Trainer page's two views — your Trainer card (#/trainer) and Friends (#/friends) — the same
// chunky switch as the PC's tabs (a red tab slides under the one you pick).
const TABS = [
  ['card', 'Trainer Card', '#/trainer'],
  ['friends', 'Friends', '#/friends'],
]

function TabIcon({ name }) {
  const ink = '#3b0a10'
  if (name === 'friends')
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="11" cy="11" r="4.5" fill="#ffd23f" stroke={ink} strokeWidth="2" />
        <path d="M3 26c0-5 3.5-8 8-8s8 3 8 8z" fill="#ffd23f" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
        <circle cx="22" cy="12" r="4" fill="#e3350d" stroke={ink} strokeWidth="2" />
        <path d="M16 26c0-4.5 2.6-7 6-7s7 2.5 7 7z" fill="#e3350d" stroke={ink} strokeWidth="2" strokeLinejoin="round" />
      </svg>
    )
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <rect x="3" y="6" width="26" height="20" rx="3" fill="#fff" stroke={ink} strokeWidth="2.2" />
      <path d="M3 10.5h26" stroke="#e3350d" strokeWidth="4" />
      <circle cx="11" cy="17" r="3" fill="#ffd23f" stroke={ink} strokeWidth="1.8" />
      <path d="M6.5 23.5c.5-2.5 2.2-3.5 4.5-3.5s4 1 4.5 3.5" fill="none" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M18 16h7M18 20h5" stroke={ink} strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

let lastIndex = 0

/** The Trainer page's tabs; `active`: 'card' | 'friends'. */
export default function TrainerTabs({ active }) {
  const index = Math.max(0, TABS.findIndex(([id]) => id === active))
  const [shown, setShown] = useState(lastIndex)
  const friends = useFriends().friends.length
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(index))
    lastIndex = index
    return () => cancelAnimationFrame(frame)
  }, [index])
  return (
    <nav className="pc-tabs is-two" aria-label="Trainer" style={{ '--active': shown }}>
      <span className="pc-tabs__slider" aria-hidden="true" />
      {TABS.map(([id, label, href]) => (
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
          <TabIcon name={id} />
          <span>
            {label}
            {id === 'friends' && friends > 0 ? ` (${friends})` : ''}
          </span>
        </a>
      ))}
    </nav>
  )
}
