import { useId } from 'react'

import { ribbonById } from '../lib/ribbons.js'

// A ribbon (placeholder art): a pleated rosette with two tails, in its region's colors.
export default function RibbonIcon({ id, size = 28, title }) {
  const ribbon = ribbonById(id)
  const gid = `ribbon${useId().replace(/:/g, '')}`
  if (!ribbon) return null
  const label = title ?? ribbon.name
  if (ribbon.kind === 'mark') return <MarkIcon mark={ribbon} size={size} label={label} />
  const [tail, rosette, center] = ribbon.colors
  return (
    <svg
      className="ribbon-icon"
      viewBox="0 0 60 80"
      width={(size * 60) / 80}
      height={size}
      role="img"
      aria-label={label}
    >
      <title>{label}</title>
      <defs>
        <radialGradient id={gid} cx="0.4" cy="0.35" r="0.7">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.5" stopColor={rosette} />
          <stop offset="1" stopColor={tail} />
        </radialGradient>
      </defs>
      {/* the two tails */}
      <path
        d="M18 44 L8 76 L17 70 L24 78 L30 48 Z"
        fill={tail}
        stroke="#1d1b20"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M42 44 L52 76 L43 70 L36 78 L30 48 Z"
        fill={tail}
        stroke="#1d1b20"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* the pleated rosette */}
      <circle cx="30" cy="30" r="25" fill={`url(#${gid})`} stroke="#1d1b20" strokeWidth="2.5" />
      <circle cx="30" cy="30" r="21" fill="none" stroke={tail} strokeWidth="5" strokeDasharray="3.2 2.4" />
      <circle cx="30" cy="30" r="13" fill={center} stroke="#1d1b20" strokeWidth="2" />
      {/* a star in the middle */}
      <path
        d="M30 21 L32.6 27.2 L39 27.6 L34 31.7 L35.6 38 L30 34.5 L24.4 38 L26 31.7 L21 27.6 L27.4 27.2 Z"
        fill={tail}
        stroke="#1d1b20"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  )
}

// A legendary's mark: a round emblem with its symbol, in its colors
function MarkIcon({ mark, size, label }) {
  const [bg, ring, symbol] = mark.colors
  const letter = /^[A-Z]$/.test(mark.symbol)
  return (
    <svg className="ribbon-icon is-mark" viewBox="0 0 64 64" width={size} height={size} role="img" aria-label={label}>
      <title>{label}</title>
      <circle cx="32" cy="32" r="29" fill={bg} stroke="#1d1b20" strokeWidth="3" />
      <circle cx="32" cy="32" r="23.5" fill="none" stroke={ring} strokeWidth="4" />
      <circle cx="32" cy="32" r="23.5" fill="none" stroke="#fff" strokeWidth="1.2" strokeDasharray="1.5 4" opacity="0.7" />
      <text
        x="32"
        y="33"
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={letter ? 30 : 25}
        fontFamily={letter ? "'Lilita One', system-ui, sans-serif" : 'system-ui, sans-serif'}
        fill={symbol}
        stroke={letter ? '#fff' : 'none'}
        strokeWidth={letter ? 1.4 : 0}
        paintOrder="stroke"
      >
        {mark.symbol}
      </text>
    </svg>
  )
}
