import { useId } from 'react'

import { ribbonById } from '../lib/ribbons.js'

// A ribbon (placeholder art): a pleated rosette with two tails, in its region's colors.
export default function RibbonIcon({ id, size = 28, title }) {
  const ribbon = ribbonById(id)
  const gid = `ribbon${useId().replace(/:/g, '')}`
  if (!ribbon) return null
  const [tail, rosette, center] = ribbon.colors
  const label = title ?? ribbon.name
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
