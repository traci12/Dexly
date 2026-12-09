import { useState } from 'react'
import { createPortal } from 'react-dom'

import { ribbonById, ribbonStory } from '../lib/ribbons.js'
import { sfxZap } from '../lib/sfx.js'
import RibbonIcon from './RibbonIcon.jsx'
import RotomNews from './RotomNews.jsx'

/**
 * A ribbon or mark you can tap: Rotom's pop-up tells you its name and what it means.
 * `children`: what to show in the button (default: the ribbon's icon at `size`).
 */
export default function RibbonButton({ id, size = 26, className = '', children }) {
  const [open, setOpen] = useState(false)
  const ribbon = ribbonById(id)
  if (!ribbon) return null
  const mark = ribbon.kind === 'mark'
  return (
    <>
      <button
        type="button"
        className={`ribbon-button ${className}`}
        aria-label={`${ribbon.name} — what is it?`}
        title={ribbon.name}
        onClick={(event) => {
          event.stopPropagation()
          sfxZap(0.6)
          setOpen(true)
        }}
      >
        {children ?? <RibbonIcon id={id} size={size} />}
      </button>
      {open &&
        createPortal(
          <RotomNews
            news={{
              tag: mark ? (ribbon.for.startsWith('experimentchu-') ? 'Experiment mark' : ribbon.for.startsWith('noble-') ? 'Noble mark' : 'Legendary mark') : 'Ribbon',
              title: ribbon.name,
              sub: mark ? ribbon.story : (ribbon.sub ?? 'Given in the Hall of Fame'),
              icon: <RibbonIcon id={id} size={mark ? 84 : 90} />,
              text: ribbonStory(ribbon),
            }}
            onClose={() => setOpen(false)}
          />,
          document.body,
        )}
    </>
  )
}
