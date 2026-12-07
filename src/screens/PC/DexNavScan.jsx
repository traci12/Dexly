import { useMemo } from 'react'

import { SPRITES } from '../../lib/pokeapi.js'

// Scanning, like the DexNav (Omega Ruby / Alpha Sapphire): the field becomes a top-down map of
// the region — grass, tall grass, water, trees, a path — with the region's Pokémon wandering
// around. A magnifying glass with a red reticle searches across the map and locks onto the one
// you'll meet (or onto empty grass when nothing's there). Covers the whole field, on top.

const gif = (id) => `${SPRITES}/other/showdown/${id}.gif`
const png = (id) => `${SPRITES}/${id}.png`

// each region's colours: [grass, tall grass, tall grass dark, water, path, trees]
const PALETTES = {
  kanto: ['#8fd16a', '#4fa83d', '#2f7a2a', '#4fa3e8', '#e8d49a', '#2e7d32'],
  johto: ['#a6cf6a', '#6da83a', '#4b7a22', '#5aa0d8', '#e3c88e', '#9c5a2a'],
  hoenn: ['#7fd67a', '#3fae4f', '#227a35', '#3a9ee6', '#f0dc9a', '#1f7a3a'],
  sinnoh: ['#a9d8b0', '#5ba36e', '#3a7550', '#6bb3e0', '#dfe8ee', '#2f5f4a'],
  hisui: ['#b6cf8a', '#7a9e4f', '#566f33', '#6aa0b8', '#d8c398', '#4a5f35'],
  unova: ['#9ccf78', '#5e9e47', '#3e7230', '#4f98d4', '#d9d0b8', '#356b3a'],
  kalos: ['#9fdc82', '#5fb352', '#3a8538', '#59b0ea', '#f0e0b0', '#2f7d45'],
  alola: ['#8ee07a', '#3fbf5a', '#25883c', '#2fc0e0', '#f7e6a8', '#2a8a4a'],
  galar: ['#93cf74', '#56a046', '#37742e', '#4a8fcf', '#d6c8a2', '#36643a'],
  paldea: ['#a5d97a', '#66b04a', '#43822f', '#4aa8e0', '#ecd9a0', '#3d7a3a'],
}

// a small seeded random so each region's map stays the same
function seeded(text) {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}

function MapSvg({ region }) {
  const [grass, tall, tallDark, water, path, tree] = PALETTES[region] ?? PALETTES.kanto
  const map = useMemo(() => {
    const r = seeded(region)
    const lakeLeft = r() < 0.5
    const patches = Array.from({ length: 5 }, () => ({ x: 30 + r() * 250, y: 40 + r() * 120, w: 40 + r() * 50, h: 26 + r() * 30 }))
    const trees = [
      ...Array.from({ length: 9 }, (_, i) => ({ x: i * 40 + r() * 14, y: 4 + r() * 10 })),
      ...Array.from({ length: 5 }, () => ({ x: (lakeLeft ? 240 : 10) + r() * 70, y: 150 + r() * 40 })),
    ]
    return { lakeLeft, patches, trees }
  }, [region])
  const lakeX = map.lakeLeft ? -20 : 220
  return (
    <svg className="dexnav__map" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <pattern id={`dexnav-tall-${region}`} width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill={tall} />
          <path d="M1 7l2-5 2 5M5 7l1.5-4 1.5 4" fill="none" stroke={tallDark} strokeWidth="1.2" />
        </pattern>
        <pattern id={`dexnav-water-${region}`} width="16" height="10" patternUnits="userSpaceOnUse">
          <rect width="16" height="10" fill={water} />
          <path d="M1 5q3-2 6 0t6 0" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="1" />
        </pattern>
        <pattern id="dexnav-grid" width="10" height="10" patternUnits="userSpaceOnUse">
          <path d="M10 0H0V10" fill="none" stroke="#000" strokeOpacity="0.06" />
        </pattern>
      </defs>
      <rect width="320" height="200" fill={grass} />
      {/* a winding path */}
      <path d="M-10 120 C 60 100, 100 150, 170 120 S 280 70, 330 90" fill="none" stroke={path} strokeWidth="22" strokeLinecap="round" />
      <path d="M-10 120 C 60 100, 100 150, 170 120 S 280 70, 330 90" fill="none" stroke="#000" strokeOpacity="0.06" strokeWidth="24" strokeDasharray="2 10" />
      {/* a lake */}
      <path
        d={`M${lakeX} 110 q 30 -24 70 -10 q 40 14 30 50 q -10 40 -60 40 q -50 -4 -40 -80z`}
        fill={`url(#dexnav-water-${region})`}
        stroke="#fff"
        strokeOpacity="0.7"
        strokeWidth="2"
        className="dexnav__water"
      />
      {/* tall grass */}
      {map.patches.map((p, i) => (
        <rect key={i} x={p.x} y={p.y} width={p.w} height={p.h} rx="6" fill={`url(#dexnav-tall-${region})`} stroke={tallDark} strokeOpacity="0.5" />
      ))}
      {/* trees */}
      {map.trees.map((t, i) => (
        <g key={i} transform={`translate(${t.x} ${t.y})`}>
          <ellipse cx="12" cy="22" rx="10" ry="3" fill="#000" opacity="0.15" />
          <circle cx="12" cy="11" r="11" fill={tree} />
          <circle cx="8" cy="7" r="4" fill="#fff" opacity="0.18" />
        </g>
      ))}
      <rect width="320" height="200" fill="url(#dexnav-grid)" />
    </svg>
  )
}

/**
 * `critters`: [{ id, x, y }] wandering Pokémon (x, y in %); `target`: { id, x, y } the one you'll
 * meet, or { x, y } with no id when nothing's there; `path`: [{ x, y }, { x, y }] where the
 * magnifying glass looks before it locks on.
 */
export default function DexNavScan({ region, regionName, time, critters, target, path }) {
  const glass = {
    '--x0': `${path[0].x}%`,
    '--y0': `${path[0].y}%`,
    '--x1': `${path[1].x}%`,
    '--y1': `${path[1].y}%`,
    '--xt': `${target.x}%`,
    '--yt': `${target.y}%`,
  }
  const mon = (c, extra = '') => (
    <img
      key={`${c.id}-${c.x}`}
      className={`dexnav__mon${extra}`}
      style={{ left: `${c.x}%`, top: `${c.y}%`, '--d': `${(c.x * 37) % 1000}ms` }}
      src={gif(c.id)}
      onError={(event) => {
        if (event.currentTarget.src.endsWith('.gif')) event.currentTarget.src = png(c.id)
      }}
      alt=""
      crossOrigin="anonymous"
      draggable="false"
    />
  )
  return (
    <div className={`dexnav is-${time}`} aria-hidden="true">
      <MapSvg region={region} />
      {critters.map((c) => mon(c))}
      {target.id && mon(target, ' is-target')}
      <span className="dexnav__glass" style={glass}>
        <span className="dexnav__lens" />
        <span className="dexnav__handle" />
        <span className="dexnav__reticle">
          <span className="dexnav__ring" />
          <span className="dexnav__dash" />
          <span className="dexnav__ball" />
        </span>
      </span>
      <span className="dexnav__tag">
        <svg viewBox="0 0 16 16" width="14" height="14">
          <circle cx="7" cy="7" r="4.5" fill="none" stroke="#fff" strokeWidth="2" />
          <path d="M10.5 10.5L14 14" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
        DexNav
      </span>
      <span className="dexnav__place">
        {regionName} · {time === 'night' ? 'Night' : 'Day'}
      </span>
      <span className="dexnav__scan" />
    </div>
  )
}
