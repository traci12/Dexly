import { TRAINER_CLASSES } from '../lib/trainers.js'

// A Trainer, drawn in SVG (front-facing, chibi): cap or bow in its class's colours, shirt, pants,
// a beard for Hikers and Veterans. `size` in px (height).
export default function TrainerSprite({ cls, size = 80, className = '' }) {
  const c = TRAINER_CLASSES.find((t) => t.id === cls) ?? TRAINER_CLASSES[0]
  const ink = '#2a1a10'
  const skin = '#f3c9a0'
  return (
    <svg
      className={`trainer-sprite ${className}`}
      viewBox="0 0 64 80"
      width={(size * 64) / 80}
      height={size}
      aria-hidden="true"
    >
      {/* legs and shoes */}
      <rect x="22" y="56" width="8" height="16" rx="2" fill={c.pants} stroke={ink} strokeWidth="1.5" />
      <rect x="34" y="56" width="8" height="16" rx="2" fill={c.pants} stroke={ink} strokeWidth="1.5" />
      <rect x="20" y="70" width="11" height="6" rx="2" fill="#3b0a10" />
      <rect x="33" y="70" width="11" height="6" rx="2" fill="#3b0a10" />
      {/* body and arms */}
      <rect x="18" y="36" width="28" height="24" rx="6" fill={c.shirt} stroke={ink} strokeWidth="1.5" />
      <rect x="11" y="38" width="8" height="18" rx="4" fill={c.shirt} stroke={ink} strokeWidth="1.5" />
      <rect x="45" y="38" width="8" height="18" rx="4" fill={c.shirt} stroke={ink} strokeWidth="1.5" />
      <circle cx="15" cy="57" r="3.5" fill={skin} stroke={ink} strokeWidth="1.2" />
      <circle cx="49" cy="57" r="3.5" fill={skin} stroke={ink} strokeWidth="1.2" />
      {/* a Poké Ball on the belt */}
      <circle cx="40" cy="55" r="3.2" fill="#fff" stroke={ink} strokeWidth="1" />
      <path d="M36.8 55a3.2 3.2 0 0 1 6.4 0z" fill="#e3350d" stroke={ink} strokeWidth="1" />
      {/* head */}
      <path
        d="M14 22c0-11 8-17 18-17s18 6 18 17c0 10-8 16-18 16s-18-6-18-16z"
        fill={c.hair}
        stroke={ink}
        strokeWidth="1.5"
      />
      <ellipse cx="32" cy="25" rx="14" ry="12" fill={skin} stroke={ink} strokeWidth="1.5" />
      <ellipse cx="26.5" cy="25" rx="2" ry="3" fill={ink} />
      <ellipse cx="37.5" cy="25" rx="2" ry="3" fill={ink} />
      <circle cx="27" cy="24" r="0.7" fill="#fff" />
      <circle cx="38" cy="24" r="0.7" fill="#fff" />
      {c.beard ? (
        <path d="M21 30c3 8 19 8 22 0-3 3-19 3-22 0z" fill={c.hair} stroke={ink} strokeWidth="1.2" />
      ) : (
        <path d="M29 31q3 2 6 0" fill="none" stroke={ink} strokeWidth="1.4" strokeLinecap="round" />
      )}
      {/* cap — or a bow */}
      {c.cap ? (
        <>
          <path d="M15 18c0-9 8-14 17-14s17 5 17 14z" fill={c.cap} stroke={ink} strokeWidth="1.5" />
          <path d="M32 18h20q2 4-3 4H32z" fill={c.cap} stroke={ink} strokeWidth="1.5" />
          <circle cx="32" cy="11" r="3" fill="#fff" stroke={ink} strokeWidth="1" />
        </>
      ) : (
        <path d="M24 8l8 5 8-5v10l-8-5-8 5z" fill={c.bow} stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />
      )}
    </svg>
  )
}
