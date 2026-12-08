import { useId } from 'react'

import { TYPE_COLORS } from '../lib/moveFx.js'
import './BadgeIcon.css'

// A Gym Badge. With `region` (and its Gym's `index`), the real badge's art — Kanto's Boulder Badge to
// Paldea's Ice Badge (src/assets/badges/<region>-<index>.png, from PokéAPI's badge images; Alola's 8
// trials: crystals); not earned yet: grey and faded. Without art: a drawn metal badge in its Gym's
// type colors, each of the 8 a different shape, or a crystal.
const ART = Object.fromEntries(
  Object.entries(import.meta.glob('../assets/badges/*.png', { eager: true, import: 'default' })).map(([path, url]) => [
    path.split('/').pop().replace('.png', ''),
    url,
  ]),
)
/** A region's badge art for its Gym `index` (0–7), or null. */
export const badgeArt = (region, index) => (region ? (ART[`${region}-${index}`] ?? null) : null)

const SHAPES = [
  'M50 6 L84 20 L94 54 L74 88 L26 88 L6 54 L16 20 Z', // gem
  'M50 4 C70 30 88 46 88 64 A38 32 0 0 1 12 64 C12 46 30 30 50 4 Z', // drop
  'M50 4 L62 36 L96 38 L70 60 L80 94 L50 74 L20 94 L30 60 L4 38 L38 36 Z', // star
  'M50 8 C62 8 64 24 76 26 C92 28 94 46 84 56 C94 68 86 88 70 86 C62 96 38 96 30 86 C14 88 6 68 16 56 C6 46 8 28 24 26 C36 24 38 8 50 8 Z', // flower
  'M50 4 L90 27 L90 73 L50 96 L10 73 L10 27 Z', // hexagon
  'M50 2 L94 50 L50 98 L6 50 Z', // diamond
  'M50 4 L90 16 L88 56 C84 78 68 90 50 96 C32 90 16 78 12 56 L10 16 Z', // shield
  'M6 30 C30 14 44 24 50 40 C56 24 70 14 94 30 C88 54 72 70 50 92 C28 70 12 54 6 30 Z', // wings
]
const CRYSTAL = 'M50 2 L80 30 L70 92 L30 92 L20 30 Z'

export default function BadgeIcon({ type = 'normal', index = 0, earned = true, crystal = false, size = 40, title, region = null }) {
  const art = badgeArt(region, index) // (Alola's trial crystals have art too)
  if (art)
    return (
      <img
        className={`badge-icon is-art${earned ? ' is-earned' : ''}`}
        src={art}
        width={size}
        height={size}
        alt={title ?? ''}
        title={title}
        aria-hidden={title ? undefined : 'true'}
        draggable="false"
      />
    )
  return <DrawnBadge type={type} index={index} earned={earned} crystal={crystal} size={size} title={title} />
}

function DrawnBadge({ type, index, earned, crystal, size, title }) {
  const [main, light, dark] = TYPE_COLORS[type] ?? TYPE_COLORS.normal
  const shape = crystal ? CRYSTAL : SHAPES[index % SHAPES.length]
  const id = `badge${useId().replace(/:/g, '')}` // (each badge its own gradient)
  return (
    <svg
      className={`badge-icon${earned ? ' is-earned' : ''}`}
      viewBox="0 0 100 100"
      width={size}
      height={size}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : 'true'}
    >
      {title && <title>{title}</title>}
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={earned ? light : '#e6e3ea'} />
          <stop offset="0.45" stopColor={earned ? main : '#c9c5cf'} />
          <stop offset="1" stopColor={earned ? dark : '#9d98a6'} />
        </linearGradient>
      </defs>
      <path d={shape} fill={`url(#${id})`} stroke={earned ? dark : '#8c8796'} strokeWidth="5" strokeLinejoin="round" />
      {/* an inner frame and a shine */}
      <path
        d={shape}
        transform="translate(50 52) scale(0.55) translate(-50 -50)"
        fill="none"
        stroke={earned ? '#fff' : '#f2f0f5'}
        strokeOpacity={earned ? 0.55 : 0.6}
        strokeWidth="6"
        strokeLinejoin="round"
      />
      {earned && <ellipse cx="36" cy="32" rx="12" ry="6" fill="#fff" opacity="0.7" transform="rotate(-30 36 32)" />}
    </svg>
  )
}
