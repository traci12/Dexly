import { useState } from 'react'

import { SPRITES } from '../../lib/pokeapi.js'

// The Adventure's world map: the Pokémon world's regions where they are in the real world they're
// based on — Unova (New York) across the ocean in the west, Alola's islands in the Pacific, Galar,
// Kalos and Paldea in Europe, and in the east the Japanese islands: Sinnoh (and Hisui, its ancient
// past) in the north, Johto and Kanto side by side, Hoenn in the south. Tap a region to see it, then
// Travel there: your partner flies over along a dotted route, and the region's field opens.

// where each region's pin is on the map (in its 400 × 250 drawing), and what's there
const MAP_SPOTS = {
  unova: { x: 70, y: 92, blurb: 'A huge modern city at dusk and its long bridge.' },
  alola: { x: 150, y: 176, blurb: 'Tropical islands: turquoise sea, beaches and palms.' },
  galar: { x: 198, y: 56, label: 'left', blurb: 'Rolling wild areas, stone walls, factories and a stadium.' },
  kalos: { x: 240, y: 86, label: 'right', blurb: 'An elegant city with a lattice tower, and fields of flowers.' },
  paldea: { x: 206, y: 120, blurb: 'Dry plains and olive groves around a giant crater.' },
  sinnoh: { x: 344, y: 46, label: 'left', blurb: 'Snowy mountains, pine woods and Mount Coronet.' },
  hisui: { x: 364, y: 30, label: 'right', blurb: 'Ancient Sinnoh: untamed, misty and wild.' },
  johto: { x: 306, y: 104, label: 'left', blurb: 'Rural fields, temples and ancient towers in autumn colours.' },
  kanto: { x: 344, y: 108, label: 'right', blurb: 'Classic forests, a coastal city and a cave.' },
  hoenn: { x: 300, y: 152, blurb: 'Tropical rainforest, a smoking volcano and the open sea.' },
}

// the land, drawn as simple blobs
const LAND = [
  // the Americas (Unova on the east coast)
  'M-10 40 Q40 30 80 50 Q100 70 92 104 Q84 128 60 140 Q40 170 30 200 Q10 230 -10 240 Z',
  // Europe: Galar's island, then the mainland with Kalos and Paldea
  'M196 48 Q206 40 212 50 Q216 64 210 76 Q200 80 196 70 Q192 58 196 48 Z',
  'M216 78 Q234 70 262 74 Q280 80 286 100 Q276 120 250 124 Q230 132 214 128 Q194 132 190 118 Q188 104 204 100 Q212 92 216 78 Z',
  // Africa's north edge
  'M190 150 Q230 140 270 150 Q290 170 280 200 Q250 230 220 230 Q200 210 190 180 Z',
  // Asia's edge
  'M300 0 L410 0 L410 30 Q380 40 352 30 Q330 26 310 34 Q296 24 300 0 Z',
  // Japan: Hokkaido (Sinnoh / Hisui), Honshu (Johto + Kanto), Kyushu (Hoenn)
  'M330 40 Q348 20 372 24 Q384 34 372 50 Q356 62 338 58 Q326 52 330 40 Z',
  'M290 108 Q300 92 322 94 Q344 92 354 76 Q364 80 362 100 Q356 120 334 122 Q310 124 292 118 Z',
  'M288 142 Q300 132 312 142 Q316 158 302 164 Q288 160 288 142 Z',
  // Alola's islands
  'M136 168 q6 -6 12 0 q-2 8 -12 0 Z',
  'M150 176 q8 -6 14 2 q-4 8 -14 -2 Z',
  'M140 182 q4 -4 8 0 q-2 5 -8 0 Z',
]

const sprite = (p) => `${SPRITES}/${p.shiny ? 'shiny/' : ''}${p.form ?? p.id}.png`

/** `regions`: lib/adventure.js REGIONS; `current`: where you are; `onTravel(id)`: go there. */
export default function WorldMap({ regions, current, partner, time = 'day', disabled = false, onTravel }) {
  const [picked, setPicked] = useState(current)
  const [flying, setFlying] = useState(null) // { from, to } while your partner flies over
  const spot = MAP_SPOTS[picked] ?? MAP_SPOTS.kanto
  const here = MAP_SPOTS[current] ?? MAP_SPOTS.kanto
  const region = regions.find((r) => r.id === picked)

  const travel = () => {
    if (disabled || flying) return
    if (picked === current) return onTravel(picked, 0)
    setFlying({ from: here, to: spot })
    onTravel(picked, 1300)
  }

  // the route: a dotted arc from where you are to where you picked
  const mid = { x: (here.x + spot.x) / 2, y: Math.min(here.y, spot.y) - 40 }
  return (
    <div className={`world-map is-${time}`}>
      <div className="world-map__area">
        <svg className="world-map__svg" viewBox="0 0 400 250" aria-hidden="true">
          <defs>
            <linearGradient id="map-sea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#5fc3f0" />
              <stop offset="1" stopColor="#2f86d6" />
            </linearGradient>
            <pattern id="map-waves" width="24" height="14" patternUnits="userSpaceOnUse">
              <path d="M2 8q4 -3 8 0t8 0" fill="none" stroke="#fff" strokeOpacity="0.25" strokeWidth="1.2" />
            </pattern>
            <pattern id="map-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M40 0H0V40" fill="none" stroke="#fff" strokeOpacity="0.12" />
            </pattern>
          </defs>
          <rect width="400" height="250" fill="url(#map-sea)" />
          <rect width="400" height="250" fill="url(#map-waves)" className="world-map__waves" />
          <rect width="400" height="250" fill="url(#map-grid)" />
          {LAND.map((d, i) => (
            <g key={i}>
              <path d={d} fill="#e9d79a" transform="translate(0 3)" />
              <path d={d} fill="#8fd16a" stroke="#5b9e45" strokeWidth="1.5" />
            </g>
          ))}
          {/* a few trees and mountains for texture */}
          {[
            [30, 120],
            [58, 160],
            [250, 100],
            [236, 186],
            [322, 116],
          ].map(([x, y]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r="4" fill="#4f9e3e" />
          ))}
          <path d="M350 50 l4 -8 l4 8 z M326 110 l4 -8 l4 8 z" fill="#8a9bb8" />
          {/* the route to where you picked */}
          {picked !== current && (
            <path
              className="world-map__route"
              d={`M${here.x} ${here.y} Q${mid.x} ${mid.y} ${spot.x} ${spot.y}`}
              fill="none"
              stroke="#fff"
              strokeWidth="2.5"
              strokeDasharray="2 6"
              strokeLinecap="round"
            />
          )}
        </svg>

        {/* the regions' pins */}
        {regions.map((r) => {
          const s = MAP_SPOTS[r.id]
          if (!s) return null
          return (
            <button
              key={r.id}
              type="button"
              className={`map-pin${picked === r.id ? ' is-picked' : ''}${current === r.id ? ' is-here' : ''}${r.id === 'hisui' ? ' is-ancient' : ''}${s.label ? ` is-label-${s.label}` : ''}`}
              style={{ left: `${(s.x / 400) * 100}%`, top: `${(s.y / 250) * 100}%` }}
              onClick={() => setPicked(r.id)}
              aria-pressed={picked === r.id}
              aria-label={r.name}
              disabled={Boolean(flying)}
            >
              <span className="map-pin__ball" aria-hidden="true" />
              <span className="map-pin__name">{r.name}</span>
            </button>
          )
        })}

        {/* your partner: where you are — or flying over */}
        {partner && (
          <img
            key={flying ? 'flying' : current}
            className={`map-partner${flying ? ' is-flying' : ''}`}
            src={sprite(partner)}
            alt=""
            crossOrigin="anonymous"
            style={{
              '--x0': `${((flying?.from ?? here).x / 400) * 100}%`,
              '--y0': `${((flying?.from ?? here).y / 250) * 100}%`,
              '--xm': `${(mid.x / 400) * 100}%`,
              '--ym': `${(mid.y / 250) * 100}%`,
              '--x1': `${((flying?.to ?? here).x / 400) * 100}%`,
              '--y1': `${((flying?.to ?? here).y / 250) * 100}%`,
            }}
          />
        )}

        <span className="world-map__title">World Map</span>
      </div>

      {/* the region you picked */}
      <div className="map-card">
        <div className="map-card__text">
          <b>
            {region?.name}
            {picked === current && <small> · You are here</small>}
          </b>
          <span>{spot.blurb}</span>
        </div>
        <button
          type="button"
          className="map-card__go"
          onClick={travel}
          disabled={disabled || Boolean(flying)}
          data-sfx="off"
        >
          {picked === current ? 'Explore' : flying ? 'Flying…' : 'Travel here'}
        </button>
      </div>
    </div>
  )
}
