import { useId } from 'react'

import { STELLAR_RAINBOW, TERA_COLORS } from '../lib/tera.js'
import { TERA_CROWNS } from './teraCrowns.js'

/** The Tera Jewel mark (a faceted crystal), in a Tera Type's colours (for the Terastallize button). */
export default function TeraIcon({ type = 'stellar', size = 30 }) {
  const id = useId()
  // a type's own Tera Jewel crown; Stellar: the rainbow jewel
  if (TERA_CROWNS[type]) return <img className="tera-crown" src={TERA_CROWNS[type]} alt="" width={size} height={size} />
  const [main, light] = TERA_COLORS[type] ?? TERA_COLORS.normal
  const stops = type === 'stellar' ? STELLAR_RAINBOW : [light, main, main]
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="1" y2="1">
          {stops.map((c, i) => (
            <stop key={i} offset={i / (stops.length - 1)} stopColor={c} />
          ))}
        </linearGradient>
      </defs>
      <path d="M16 2 27 9.5v13L16 30 5 22.5v-13z" fill={`url(#${id}-g)`} stroke="#3b0a10" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M16 2v9.5M5 9.5l11 2 11-2M16 11.5 10 30M16 11.5 22 30M5 22.5l5 7.5M27 22.5l-5 7.5" fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="1" />
      <path d="M9 8.5 13 6" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}
