import { useState } from 'react'

import BadgeIcon from '../../components/BadgeIcon.jsx'
import TrainerSprite from '../../components/TrainerSprite.jsx'
import { leaderArt } from '../../lib/leaderArt.js'
import {
  ELITE_COUNT,
  GYM_COUNT,
  leagueOf,
  leagueOpen,
  gymsOf,
  leaderOf,
  leagueStep,
  leagueSteps,
  holdsTitle,
  nextGym,
  progressOf,
  titleOf,
} from '../../lib/league.js'
import { TYPE_COLORS } from '../../lib/moveFx.js'
import { nextNoble, NOBLES, useNobles } from '../../lib/nobles.js'
import { originOpen } from '../../lib/origin.js'
import { TRIALS, trialHeard, trialOpen, trialsIn, useHeardTrials } from '../../lib/trials.js'
import useBag from '../../hooks/useBag.js'
import useBox from '../../hooks/useBox.js'
import usePartner from '../../hooks/usePartner.js'
import { spendItems } from '../../lib/bag.js'
import { ZYGARDE } from '../../lib/held.js'
import { updateOwned } from '../../lib/partner.js'
import { sfxEvolveDone, sfxGrumble } from '../../lib/sfx.js'
import { SPRITES } from '../../lib/pokeapi.js'
import '../../components/League.css'
import './RegionMap.css'

// A region's own map (after you travel there from the World Map): its land drawn in its own
// style — Kanto's Indigo Plateau and Cinnabar Island, Johto's autumn hills and Lake of Rage,
// Hoenn's islands and volcano, Sinnoh's Mt. Coronet and snowy north, Unova's city bay, Kalos's
// star-shaped Lumiose, Alola's four islands, Galar's long island up to Wyndon, Paldea's Great
// Crater — with its 8 Gyms in their towns along the route, in order, to the Pokémon League.
// Tap a Gym or the League to take it on; or Scan for wild Pokémon (the DexNav).

// ---------- map pieces (drawn in a 400 × 260 box) ----------
const Mountain = ({ x, y, s = 1, snow = false, color = '#9a8f86' }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-16 8 L-2 -14 L4 -6 L9 -12 L20 8 Z" fill={color} stroke="#5e544c" strokeWidth="1.2" />
    {snow && <path d="M-6 -7 L-2 -14 L2 -8 Z M7 -9 L9 -12 L12 -7 Z" fill="#fff" />}
  </g>
)
const Trees = ({ x, y, n = 5, color = '#3f8f45', r = 5 }) => (
  <g>
    {Array.from({ length: n }, (_, i) => (
      <circle
        key={i}
        cx={x + (i % 3) * r * 1.6 - r * 1.6}
        cy={y + Math.floor(i / 3) * r * 1.4}
        r={r}
        fill={color}
        stroke="#000"
        strokeOpacity="0.12"
      />
    ))}
  </g>
)
const City = ({ x, y, n = 4, color = '#cfd6e3' }) => (
  <g>
    {Array.from({ length: n }, (_, i) => (
      <rect
        key={i}
        x={x - n * 3.5 + i * 7}
        y={y - 6 - (i % 2) * 5}
        width="6"
        height={10 + (i % 2) * 5}
        fill={color}
        stroke="#56607a"
        strokeWidth="0.8"
      />
    ))}
  </g>
)
const Lake = ({ x, y, rx = 14, ry = 8 }) => (
  <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#5fb6ef" stroke="#fff" strokeOpacity="0.7" strokeWidth="1.5" />
)
const Volcano = ({ x, y }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-20 10 L-6 -12 L6 -12 L20 10 Z" fill="#8a5a44" stroke="#5a3424" strokeWidth="1.2" />
    <path d="M-6 -12 L6 -12 L4 -8 L-4 -8 Z" fill="#ff7a1a" />
    <g className="region-map__smoke" fill="#cfcfcf">
      <circle cx="0" cy="-18" r="4" />
      <circle cx="5" cy="-25" r="5" />
      <circle cx="11" cy="-32" r="6" />
    </g>
  </g>
)
const Snow = ({ d }) => <path d={d} fill="#f4f8ff" stroke="#c9d8ea" strokeWidth="1" />

// each region: its sea and land colours, the land, landmarks, the start town, the Gym towns (in
// the order of its Gyms), the League
const REGION_MAPS = {
  kanto: {
    sea: ['#5fc3f0', '#2f86d6'],
    land: ['#8fd16a', '#5b9e45'],
    shapes: [
      'M18 26 H368 Q384 70 372 128 Q362 196 306 210 Q262 228 222 232 Q160 238 134 222 Q100 224 80 200 Q58 150 38 120 Q10 80 18 26 Z',
      'M98 234 q12 -10 24 0 q-4 14 -24 0 Z',
    ],
    deco: (
      <>
        <Mountain x={188} y={66} s={1.1} />
        <Mountain x={30} y={60} s={0.9} />
        <Trees x={112} y={116} n={6} />
        <City x={262} y={132} n={5} />
        <Trees x={320} y={170} n={4} color="#4a9d4f" />
      </>
    ),
    start: [110, 206, 'Pallet Town'],
    gyms: [
      [110, 86, 'Pewter City'],
      [260, 68, 'Cerulean City'],
      [262, 186, 'Vermilion City'],
      [200, 130, 'Celadon City'],
      [200, 214, 'Fuchsia City'],
      [262, 128, 'Saffron City'],
      [110, 236, 'Cinnabar Island'],
      [110, 158, 'Viridian City'],
    ],
    league: [42, 50, 'Indigo Plateau'],
  },
  johto: {
    sea: ['#6fc3e8', '#2f7fc8'],
    land: ['#c2c86a', '#8a9638'],
    shapes: [
      'M70 20 H392 V236 Q330 248 270 236 Q210 246 150 232 Q100 226 80 190 Q70 150 90 120 Q60 90 70 20 Z',
      'M26 160 q14 -12 28 0 q-6 16 -28 0 Z',
    ],
    deco: (
      <>
        <Lake x={250} y={40} rx={20} ry={10} />
        <Trees x={232} y={204} n={6} color="#e2722f" />
        <Trees x={300} y={150} n={5} color="#d9a12f" />
        {/* Bell Tower */}
        <g transform="translate(184 92)">
          <path d="M-5 14 V-6 L0 -14 L5 -6 V14 Z" fill="#c94f3a" stroke="#6a2318" />
          <path d="M-8 -2 H8 M-7 6 H7" stroke="#6a2318" strokeWidth="2" />
        </g>
        <Mountain x={345} y={110} s={1.1} />
        <City x={172} y={184} n={4} />
      </>
    ),
    start: [342, 206, 'New Bark Town'],
    gyms: [
      [262, 130, 'Violet City'],
      [232, 222, 'Azalea Town'],
      [160, 184, 'Goldenrod City'],
      [168, 112, 'Ecruteak City'],
      [40, 162, 'Cianwood City'],
      [104, 150, 'Olivine City'],
      [262, 74, 'Mahogany Town'],
      [334, 64, 'Blackthorn City'],
    ],
    league: [376, 30, 'Indigo Plateau'],
  },
  hoenn: {
    sea: ['#46c6e8', '#1a8fd0'],
    land: ['#62cf6e', '#2f9a48'],
    shapes: [
      'M10 20 H260 Q280 60 250 90 Q230 120 210 150 Q190 200 160 214 Q110 220 70 214 Q30 200 14 160 Q4 100 10 20 Z',
      'M28 236 q12 -10 24 0 q-6 12 -24 0 Z',
      'M318 104 q16 -14 32 0 q-8 18 -32 0 Z',
      'M282 170 q18 -16 36 0 q-10 20 -36 0 Z',
      'M362 192 q12 -12 26 0 q-8 16 -26 0 Z',
    ],
    deco: (
      <>
        <Volcano x={150} y={70} />
        <Trees x={200} y={54} n={6} color="#1d7a35" />
        <Trees x={80} y={60} n={5} color="#2a8a3e" />
        <circle cx="300" cy="170" r="7" fill="#2f86d6" stroke="#fff" strokeOpacity="0.6" />
        <City x={150} y={196} n={3} />
      </>
    ),
    start: [96, 206, 'Littleroot Town'],
    gyms: [
      [40, 100, 'Rustboro City'],
      [40, 236, 'Dewford Town'],
      [150, 140, 'Mauville City'],
      [118, 92, 'Lavaridge Town'],
      [60, 172, 'Petalburg City'],
      [214, 50, 'Fortree City'],
      [334, 104, 'Mossdeep City'],
      [300, 168, 'Sootopolis City'],
    ],
    league: [376, 192, 'Ever Grande City'],
  },
  sinnoh: {
    sea: ['#8fcdea', '#3f8fc8'],
    land: ['#9ccf86', '#5f9a5a'],
    shapes: [
      'M20 40 Q60 10 140 14 Q220 6 300 20 Q350 40 340 90 Q330 130 360 170 Q376 220 330 236 Q260 246 190 238 Q120 246 70 232 Q30 210 36 170 Q14 120 20 40 Z',
      'M352 98 q12 -12 26 0 q-8 16 -26 0 Z',
    ],
    deco: (
      <>
        <Snow d="M40 40 Q100 14 160 18 Q220 10 290 22 Q300 52 240 56 Q190 62 140 58 Q80 64 40 40 Z" />
        {[60, 90, 120, 150, 180, 210].map((y) => (
          <Mountain key={y} x={192} y={y} s={1.05} snow={y < 100} />
        ))}
        <Lake x={170} y={44} rx={12} ry={6} />
        <Lake x={66} y={226} rx={12} ry={6} />
        <Lake x={268} y={214} rx={12} ry={6} />
        <Trees x={104} y={120} n={6} color="#2d6e45" />
        <City x={90} y={178} n={4} />
      </>
    ),
    start: [70, 214, 'Twinleaf Town'],
    gyms: [
      [146, 176, 'Oreburgh City'],
      [140, 96, 'Eterna City'],
      [304, 120, 'Veilstone City'],
      [292, 202, 'Pastoria City'],
      [240, 164, 'Hearthome City'],
      [40, 146, 'Canalave City'],
      [206, 28, 'Snowpoint City'],
      [350, 206, 'Sunyshore City'],
    ],
    league: [366, 100, 'Pokémon League'],
  },
  unova: {
    sea: ['#5f9fd0', '#2a5c94'],
    land: ['#86c46e', '#4a8a40'],
    shapes: ['M14 16 H386 V240 H14 Z'],
    deco: (
      <>
        {/* the bay by Castelia, and the river to the west */}
        <path d="M150 260 Q160 206 186 200 Q214 204 226 260 Z" fill="#3c6e9e" stroke="#fff" strokeOpacity="0.5" />
        <path d="M100 16 Q116 80 98 130 Q84 170 110 260" fill="none" stroke="#3c6e9e" strokeWidth="10" />
        {/* the drawbridge to Driftveil */}
        <path d="M92 140 H122" stroke="#c9a46a" strokeWidth="4" />
        <City x={188} y={186} n={6} color="#a9b6c8" />
        <Trees x={240} y={170} n={6} color="#356b3a" />
        <Mountain x={86} y={60} s={1} snow />
        <Mountain x={140} y={40} s={1} snow />
        {/* Nimbasa's Ferris wheel */}
        <circle cx="222" cy="122" r="8" fill="none" stroke="#e0457b" strokeWidth="2" />
      </>
    ),
    start: [344, 214, 'Nuvema Town'],
    gyms: [
      [266, 206, 'Striaton City'],
      [222, 222, 'Nacrene City'],
      [188, 172, 'Castelia City'],
      [204, 128, 'Nimbasa City'],
      [130, 140, 'Driftveil City'],
      [62, 92, 'Mistralton City'],
      [136, 46, 'Icirrus City'],
      [284, 56, 'Opelucid City'],
    ],
    league: [206, 26, 'Pokémon League'],
  },
  kalos: {
    sea: ['#7fc6f0', '#3a86d0'],
    land: ['#a8e092', '#5ea050'],
    shapes: ['M60 14 H392 V246 H120 Q90 230 80 200 Q50 170 40 130 Q30 80 60 14 Z'],
    deco: (
      <>
        {/* Lumiose City, a star around Prism Tower */}
        <path
          d="M200 106 L208 122 L226 124 L212 136 L216 154 L200 144 L184 154 L188 136 L174 124 L192 122 Z"
          fill="#e8dcc8"
          stroke="#8a7a5a"
        />
        <path d="M197 136 L200 112 L203 136 Z" fill="#6a6f88" />
        <Trees x={128} y={150} n={6} color="#45903c" />
        <Snow d="M310 110 Q340 96 392 104 V160 Q350 168 320 150 Q300 130 310 110 Z" />
        <Mountain x={300} y={30} s={1} />
        {/* flower fields */}
        {[
          [250, 200],
          [262, 206],
          [274, 198],
          [238, 206],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="3.5" fill="#ff8fc7" />
        ))}
      </>
    ),
    start: [232, 220, 'Vaniville Town'],
    gyms: [
      [226, 180, 'Santalune City'],
      [62, 112, 'Cyllage City'],
      [96, 52, 'Shalour City'],
      [166, 38, 'Coumarine City'],
      [200, 130, 'Lumiose City'],
      [256, 52, 'Laverre City'],
      [330, 76, 'Anistar City'],
      [354, 134, 'Snowbelle City'],
    ],
    league: [306, 22, 'Pokémon League'],
  },
  alola: {
    sea: ['#3fd4d6', '#1f8fc0'],
    land: ['#5ccf6a', '#2f9a48'],
    shapes: [
      'M40 150 Q70 128 104 142 Q120 170 96 196 Q60 206 42 186 Q28 168 40 150 Z',
      'M124 96 Q160 70 206 86 Q224 116 200 146 Q160 162 132 146 Q112 120 124 96 Z',
      'M232 70 Q280 36 330 58 Q350 96 320 128 Q280 146 246 128 Q222 100 232 70 Z',
      'M300 192 Q330 170 372 184 Q382 210 356 228 Q320 236 302 220 Q292 206 300 192 Z',
    ],
    deco: (
      <>
        {/* beaches */}
        <path d="M40 186 Q60 206 96 196" fill="none" stroke="#f4dfa6" strokeWidth="5" />
        <path d="M132 146 Q160 162 200 146" fill="none" stroke="#f4dfa6" strokeWidth="5" />
        <Volcano x={186} y={100} />
        {/* Mount Lanakila, snowy */}
        <Mountain x={282} y={66} s={1.4} snow color="#b8b0a8" />
        <Trees x={160} y={128} n={5} color="#1f7a3a" />
      </>
    ),
    start: [66, 152, 'Iki Town'],
    gyms: [
      [86, 182, 'Verdant Cavern'],
      [142, 96, 'Brooklet Hill'],
      [200, 104, 'Wela Volcano Park'],
      [168, 140, 'Lush Jungle'],
      [312, 106, 'Hokulani Observatory'],
      [256, 120, 'Thrifty Megamart'],
      [320, 214, 'Poni Gauntlet'],
      [354, 194, 'Exeggutor Island'],
    ],
    league: [282, 46, 'Mount Lanakila'],
  },
  galar: {
    sea: ['#6aa6d0', '#2f6a9c'],
    land: ['#8fbf72', '#4f8a40'],
    shapes: [
      'M130 10 Q200 0 270 12 Q300 60 284 110 Q300 160 280 200 Q260 250 200 252 Q140 250 122 210 Q100 160 116 110 Q100 60 130 10 Z',
    ],
    deco: (
      <>
        <Snow d="M150 30 Q200 14 250 30 Q250 64 200 70 Q156 66 150 30 Z" />
        {/* the Wild Area's lake */}
        <Lake x={200} y={140} rx={20} ry={9} />
        <Trees x={110} y={92} n={6} color="#2f5e3a" />
        {/* Hammerlocke's castle and Wyndon's tower */}
        <rect x="194" y="96" width="14" height="12" fill="#b9a98a" stroke="#6e5a3a" />
        <rect x="203" y="10" width="4" height="16" fill="#8a96b0" />
        <City x={204} y={168} n={4} color="#c9b49a" />
      </>
    ),
    start: [196, 236, 'Postwick'],
    gyms: [
      [160, 214, 'Turffield'],
      [252, 204, 'Hulbury'],
      [202, 166, 'Motostoke'],
      [146, 122, 'Stow-on-Side'],
      [126, 88, 'Ballonlea'],
      [190, 56, 'Circhester'],
      [264, 62, 'Spikemuth'],
      [202, 104, 'Hammerlocke'],
    ],
    league: [206, 26, 'Wyndon'],
  },
  paldea: {
    sea: ['#5ab6e8', '#2a7cc0'],
    land: ['#d8c27a', '#9a8a3e'],
    shapes: ['M40 70 Q90 14 200 12 Q320 14 366 70 Q392 130 360 196 Q300 248 200 248 Q100 248 44 196 Q12 130 40 70 Z'],
    deco: (
      <>
        {/* the Great Crater */}
        <circle cx="200" cy="124" r="30" fill="#6a5a44" stroke="#3a2e22" strokeWidth="2" />
        <circle cx="200" cy="124" r="20" fill="#2a2a3a" />
        <Snow d="M150 28 Q200 10 280 26 Q280 52 220 50 Q170 52 150 28 Z" />
        {/* olive groves */}
        <Trees x={110} y={156} n={6} color="#7a8f4a" />
        <Trees x={300} y={150} n={5} color="#7a8f4a" />
        <City x={204} y={196} n={5} color="#f0d9b5" />
      </>
    ),
    start: [150, 230, 'Cabo Poco'],
    gyms: [
      [118, 176, 'Cortondo'],
      [146, 120, 'Artazon'],
      [310, 92, 'Levincia'],
      [96, 76, 'Cascarrafa'],
      [222, 64, 'Medali'],
      [268, 30, 'Montenevera'],
      [76, 200, 'Alfornada'],
      [176, 28, 'Glaseado Mountain'],
    ],
    league: [254, 200, 'Pokémon League'],
  },
  // (Hisui has no Gyms: its areas around Jubilife Village)
  hisui: {
    sea: ['#7aa8b8', '#3f6e80'],
    land: ['#9fc27a', '#6f9a4a'],
    shapes: ['M24 40 Q80 10 200 14 Q320 10 372 44 Q392 120 366 200 Q300 246 200 246 Q100 246 36 200 Q8 120 24 40 Z'],
    deco: (
      <>
        <Snow d="M120 30 Q200 10 290 30 Q280 60 200 62 Q130 60 120 30 Z" />
        {[90, 120, 150].map((y) => (
          <Mountain key={y} x={196} y={y} s={1.1} snow={y < 100} />
        ))}
        <Trees x={110} y={160} n={6} color="#3d5e33" />
        <Lake x={290} y={180} rx={18} ry={8} />
      </>
    ),
    start: [200, 218, 'Jubilife Village'],
    areas: [
      [104, 172, 'Obsidian Fieldlands'],
      [290, 160, 'Crimson Mirelands'],
      [334, 84, 'Cobalt Coastlands'],
      [196, 110, 'Coronet Highlands'],
      [204, 36, 'Alabaster Icelands'],
    ],
  },
}

const pct = (x, y) => ({ left: `${(x / 400) * 100}%`, top: `${(y / 260) * 100}%` })
// (a label near the map's edge opens inward)
const edge = (x) => (x > 320 ? ' is-edge-right' : x < 70 ? ' is-edge-left' : '')
const sprite = (p) => `${SPRITES}/${p.shiny ? 'shiny/' : ''}${p.form ?? p.id}.png`
const typeName = (type) => type[0].toUpperCase() + type.slice(1)

/**
 * `region`: where you are; `league`: your League progress (useLeague); `onChallenge(kind, index)`;
 * `onScan()`: go look for wild Pokémon; `onWorldMap()`: back to the World Map.
 */
export default function RegionMap({
  region,
  focus = null,
  starter = null,
  regionName,
  league,
  partner,
  time = 'day',
  resting,
  disabled,
  onChallenge,
  onScan,
  onWorldMap,
}) {
  const map = REGION_MAPS[region] ?? REGION_MAPS.kanto
  const data = leagueOf(region)
  const gyms = gymsOf(region, starter) // (Unova's first Gym depends on your starter)
  const progress = progressOf(league, region)
  const gym = data ? nextGym(league, region) : null
  const open = data ? leagueOpen(league, region) : false
  // Hisui: its Noble Pokémon, one in each wild area, in order (lib/nobles.js)
  const nobles = useNobles()
  const heard = useHeardTrials() // (a trial's place shows once Rotom has introduced it)
  const noble = region === 'hisui' ? nextNoble(nobles) : null
  // …and once all five are calmed: the Hall of Origin, atop Mount Coronet (lib/origin.js)
  const hall = region === 'hisui' && originOpen(nobles)
  // a Champion's legendary trials (Johto: Ho-Oh's Bell Tower, Lugia's Whirl Islands — lib/trials.js)
  const trials = data || region === 'hisui'
    ? trialsIn(region)
        .filter((id) => trialOpen(id, league, nobles) && trialHeard(id, heard, nobles))
        // (one place, several battles in turn — Sinnoh's Hall of Origin: the latest one's pin)
        .filter((id, _, open) => !open.some((o) => o !== id && TRIALS[o].at === TRIALS[id].at && TRIALS[o].after?.includes(id)))
    : []
  // Alola, once Zygarde has joined you: the Reassembly Unit (Zygarde Cells → its Forme, its ability)
  const reassembly = region === 'alola' && nobles.zygarde === 'caught'
  const [picked, setPicked] = useState(() =>
    // (a place Rotom's news just showed you: picked)
    trials.includes(focus) || (focus === 'origin' && hall) || (focus === 'reassembly' && reassembly)
      ? focus
      : (gym ?? (data ? 'league' : (noble ?? (hall && nobles.origin !== 'caught' ? 'origin' : 'start')))),
  )
  // a legendary's place Rotom has just introduced: it's picked, so you see what it is
  const shown = trials.join()
  const [shownBefore, setShownBefore] = useState(shown)
  if (shown !== shownBefore) {
    setShownBefore(shown)
    const added = trials.find((id) => !shownBefore.split(',').includes(id))
    if (added) setPicked(added)
  }
  // where you stand: the last Gym you won (or the start town)
  const lastWon = data ? [...Array(GYM_COUNT).keys()].filter((i) => progress.badges[i]).pop() : undefined
  const here = lastWon === undefined ? map.start : map.gyms[lastWon]

  // the route: start → each Gym in order → the League
  const stops = [map.start, ...(map.gyms ?? map.areas ?? []), ...(map.league ? [map.league] : [])]
  const route = stops.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ')

  const step = progress.elite
  const next = leagueStep(step)
  // (Hoenn's second Champion is a surprise: it only shows once you've beaten the first)
  const totalSteps = step > ELITE_COUNT ? leagueSteps(region) : ELITE_COUNT + 1
  const nextLeader = data && open ? leaderOf(region, next.kind, next.index) : null
  const badgeWord = data?.trials ? 'Z-Crystals' : 'Badges'
  // you're the Champion here: every Gym and the League battle you again, at full strength — a
  // rematch run is the 8 Gyms in order, then the League (and again, run after run)
  const rematch = Boolean(progress.champion)
  const reigning = data ? holdsTitle(league, region) : false // (your run ends in a title defense)
  const rematchGym = rematch && progress.rematchGyms < GYM_COUNT ? progress.rematchGyms : null
  const leagueReady = open && (!rematch || rematchGym === null)

  // the card for what you picked
  let card
  if (typeof picked === 'number' && data) {
    const g = gyms[picked]
    const [, , town] = map.gyms[picked]
    const won = progress.badges[picked]
    card = (
      <>
        {/* (a silhouette until you've beaten them) */}
        <TrainerSprite
          cls={g.look === 'f' ? 'acef' : 'ace'}
          art={leaderArt(region, g.name)}
          size={58}
          className={won ? '' : 'is-silhouette'}
        />
        <div className="map-card__text">
          <b>{town}</b>
          <span>
            {titleOf(region, 'gym', g)} {g.name} ·{' '}
            <span
              className="league__type"
              style={{ background: TYPE_COLORS[g.type]?.[0], borderColor: TYPE_COLORS[g.type]?.[2] }}
            >
              {typeName(g.type)}
            </span>
          </span>
          <small>
            {rematch
              ? picked < progress.rematchGyms
                ? `✓ Rematched this run`
                : picked === rematchGym
                  ? `Rematch: 6 Pokémon, up to Lv. ${72 + picked}`
                  : `Rematch ${gyms[rematchGym]?.name ?? 'the earlier Gyms'} first`
              : won
                ? `✓ ${g.badge} earned`
                : picked === gym
                  ? `Win the ${g.badge}!`
                  : `Beat ${gyms[gym]?.name ?? 'the earlier Gyms'} first`}
          </small>
        </div>
        {(rematch ? picked === rematchGym : picked === gym) && (
          <button
            type="button"
            className={`map-card__go${rematch ? ' is-rematch' : ''}`}
            onClick={() => onChallenge('gym', picked)}
            disabled={disabled || resting}
            data-sfx="off"
          >
            {rematch ? 'Rematch!' : 'Challenge!'}
          </button>
        )}
      </>
    )
  } else if (picked === 'league' && data) {
    card = (
      <>
        <span className="league__crown" aria-hidden="true">
          {reigning ? '👑' : open ? '🏟' : '🔒'}
        </span>
        <div className="map-card__text">
          <b>{map.league[2]}</b>
          <span>
            {open
              ? next.kind === 'champion'
                ? reigning
                  ? `Title defense: ${nextLeader.name} challenges you!`
                  : `Champion ${nextLeader.name}`
                : `${titleOf(region, 'elite', nextLeader)}: ${nextLeader.name}`
              : 'The Pokémon League'}
          </span>
          {open && !leagueReady ? (
            <small>
              Rematch run: beat all 8 Gyms again, in order, to re-enter ({progress.rematchGyms}/{GYM_COUNT}).
            </small>
          ) : open ? (
            <>
              <span className="league__steps" aria-label={`Battle ${step + 1} of ${totalSteps}`}>
                {Array.from({ length: totalSteps }, (_, i) => (
                  <i key={i} className={i < step ? 'is-done' : i === step ? 'is-now' : ''} />
                ))}
              </span>
              <small>
                {reigning
                  ? 'You’re the Champion: the Elite Four, then the former Champion challenges you — lose and they take the title back.'
                  : rematch
                  ? 'Rematch at full strength, up to Lv. 91 — no healing, lose and start over.'
                  : 'One after another, no healing — lose and start over.'}
              </small>
            </>
          ) : (
            <small>
              Collect all {GYM_COUNT} {badgeWord} to enter.
            </small>
          )}
        </div>
        {leagueReady && (
          <button
            type="button"
            className="map-card__go"
            onClick={() => onChallenge(next.kind, next.index)}
            disabled={disabled || resting}
            data-sfx="off"
          >
            {step === 0 && !progress.gate ? (rematch ? 'Rematch!' : 'Enter!') : 'Next!'}
          </button>
        )}
      </>
    )
  } else if (picked === 'reassembly' && reassembly) {
    card = <ReassemblyCard />
  } else if (trials.includes(picked)) {
    const trial = TRIALS[picked]
    const status = nobles[picked] ?? null
    card = (
      <>
        <img
          className={`map-card__noble${status ? '' : ' is-silhouette'}`}
          src={trial.art ?? `${SPRITES}/${trial.form ?? trial.species}.png`}
          alt=""
          width="58"
          height="58"
        />
        <div className="map-card__text">
          <b>{trial.place}</b>
          <span>
            ✦ {trial.name} · {trial.title}
          </span>
          <small>
            {status === 'caught'
              ? trial.reward === 'zygarde'
                ? '✓ Zygarde 10% joined you — the city is calm now'
                : `✓ ${trial.name} was caught — the ${trial.place} is quiet now`
              : status === 'calmed'
                ? trial.region === 'hisui'
                  ? 'Calm — waiting for you: an Origin Ball catches it!'
                  : 'Calm — waiting for you: any ball catches it!'
                : trial.cardText
                  ? trial.cardText
                : trial.shatter
                  ? `Out of control · Lv. ${trial.level} · break its armor, then calm Mewtwo (twice the HP) — only a Master Ball can catch it`
                  : trial.originForme
                    ? `${trial.frenzied ? 'Frenzied · ' : ''}Lv. ${trial.level} · its Origin Forme, then its usual form (twice the HP) — no healing; then any ball catches it`
                  : trial.reward === 'zygarde'
                    ? `Its 10%, 50% and Complete Formes in a row (Lv. ${trial.guardLevel}–${trial.level}, Mega Evolves) — no healing`
                    : trial.guardians.length
                      ? `${trial.guardians.length} guardians (Lv. ${trial.guardLevel}), then ${trial.name} (Lv. ${trial.level}, twice the HP) — no healing`
                      : `Lv. ${trial.level}, twice the HP — beat it, then any ball catches it`}
          </small>
        </div>
        {status !== 'caught' && (
          <button
            type="button"
            className={`map-card__go${status === 'calmed' ? '' : ' is-rematch'}`}
            onClick={() => onChallenge(status === 'calmed' ? 'catch-noble' : 'trial', picked)}
            disabled={disabled || (resting && status !== 'calmed')}
            data-sfx="off"
          >
            {status === 'calmed' ? 'Catch!' : 'Challenge!'}
          </button>
        )}
      </>
    )
  } else if (picked === 'origin' && hall) {
    const status = nobles.origin ?? null
    card = (
      <>
        <img
          className={`map-card__noble${status ? '' : ' is-silhouette'}`}
          src={`${SPRITES}/493.png`}
          alt=""
          width="58"
          height="58"
        />
        <div className="map-card__text">
          <b>Hall of Origin</b>
          <span>✦ Arceus · The Original One</span>
          <small>
            {status === 'caught'
              ? '✓ Arceus was caught — the Hall of Origin is quiet now'
              : status === 'calmed'
                ? 'Calm — waiting for you: an Origin Ball catches it!'
                : 'Frenzied · Lv. 100 · all 18 forms in a row, no healing — its original form last, twice as tough'}
          </small>
        </div>
        {status !== 'caught' && (
          <button
            type="button"
            className={`map-card__go${status === 'calmed' ? '' : ' is-rematch'}`}
            onClick={() => onChallenge(status === 'calmed' ? 'catch-noble' : 'origin', 'origin')}
            disabled={disabled || (resting && status !== 'calmed')}
            data-sfx="off"
          >
            {status === 'calmed' ? 'Catch!' : 'Enter!'}
          </button>
        )}
      </>
    )
  } else if (region === 'hisui' && typeof picked === 'number' && NOBLES[picked]) {
    const n = NOBLES[picked]
    const status = nobles[picked] ?? null
    card = (
      <>
        <img
          className={`map-card__noble${status ? '' : ' is-silhouette'}`}
          src={`${SPRITES}/${n.look}.png`}
          alt=""
          width="58"
          height="58"
        />
        <div className="map-card__text">
          <b>{map.areas[picked][2]}</b>
          <span>
            ♛ Noble {n.name} · {n.title}
          </span>
          <small>
            {status === 'caught'
              ? '✓ Calmed and caught'
              : status === 'calmed'
                ? 'Calmed — waiting for you: an Origin Ball catches it!'
                : picked === noble
                  ? `Frenzied · Lv. ${n.level} · twice the HP — no ball works till it's calm`
                  : `Calm ${NOBLES[noble]?.name ?? 'the earlier Nobles'} first`}
          </small>
        </div>
        {(status === 'calmed' || (!status && picked === noble)) && (
          <button
            type="button"
            className={`map-card__go${status === 'calmed' ? '' : ' is-rematch'}`}
            onClick={() => onChallenge(status === 'calmed' ? 'catch-noble' : 'noble', picked)}
            disabled={disabled || (resting && !status)}
            data-sfx="off"
          >
            {status === 'calmed' ? 'Catch!' : 'Challenge!'}
          </button>
        )}
      </>
    )
  } else {
    const spot = typeof picked === 'number' ? map.areas?.[picked] : map.start
    card = (
      <div className="map-card__text">
        <b>{spot?.[2]}</b>
        <span>
          {data
            ? 'Where your journey started.'
            : 'No Gyms in Hisui — the Pokémon League doesn’t exist yet. Explore its wild lands!'}
        </span>
      </div>
    )
  }

  return (
    <div className={`world-map region-map is-${time} region-map--${region}`}>
      {/* (above the map, so nothing covers a pin) */}
      <div className="region-map__head">
        <span className="world-map__title region-map__title">{regionName}</span>
        {data && (
          <span className="region-map__badges">
            {Object.keys(progress.badges).length}/{GYM_COUNT} {badgeWord}
            {reigning ? ' · 👑 Champion' : progress.champion ? ' · Title lost' : ''}
          </span>
        )}
      </div>
      <div className="world-map__area region-map__area">
        <svg className="world-map__svg" viewBox="0 0 400 260" aria-hidden="true">
          <defs>
            <linearGradient id={`rm-sea-${region}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={map.sea[0]} />
              <stop offset="1" stopColor={map.sea[1]} />
            </linearGradient>
            <pattern id="rm-waves" width="24" height="14" patternUnits="userSpaceOnUse">
              <path d="M2 8q4 -3 8 0t8 0" fill="none" stroke="#fff" strokeOpacity="0.22" strokeWidth="1.2" />
            </pattern>
          </defs>
          <rect width="400" height="260" fill={`url(#rm-sea-${region})`} />
          <rect width="400" height="260" fill="url(#rm-waves)" className="world-map__waves" />
          {map.shapes.map((d, i) => (
            <g key={i}>
              <path d={d} fill="#e9d79a" transform="translate(0 3)" />
              <path d={d} fill={map.land[0]} stroke={map.land[1]} strokeWidth="1.8" />
            </g>
          ))}
          {map.deco}
          {/* the route, in Gym order */}
          <path
            d={route}
            fill="none"
            stroke="#fff"
            strokeOpacity="0.85"
            strokeWidth="2.2"
            strokeDasharray="3 5"
            strokeLinecap="round"
          />
          <circle cx={map.start[0]} cy={map.start[1]} r="5" fill="#fff" stroke="#3b0a10" strokeWidth="1.5" />
        </svg>

        {/* the Gyms: their Badge once won; the next one glows */}
        {data &&
          map.gyms.map(([x, y, town], i) => {
            const g = gyms[i]
            const won = Boolean(progress.badges[i])
            return (
              <button
                key={town}
                type="button"
                className={`region-pin${won ? ' is-won' : ''}${i === (rematch ? rematchGym : gym) ? ' is-next' : ''}${picked === i ? ' is-picked' : ''}${!won && i !== gym ? ' is-locked' : ''}${edge(x)}`}
                style={pct(x, y)}
                onClick={() => setPicked(i)}
                aria-label={`${town} Gym: ${g.name}${won ? ', Badge earned' : ''}`}
              >
                <BadgeIcon type={g.type} index={i} crystal={data.trials} earned={won || i === gym} region={region} size={22} />
                {picked === i && <span className="map-pin__name">{town}</span>}
              </button>
            )
          })}
        {map.areas?.map(([x, y, name], i) => (
          <button
            key={name}
            type="button"
            className={`map-pin is-ancient${picked === i ? ' is-picked' : ''}${region === 'hisui' && NOBLES[i] ? ` is-noble${nobles[i] ? ` is-${nobles[i]}` : i === noble ? ' is-next' : ''}` : ''}${edge(x)}`}
            style={pct(x, y)}
            onClick={() => setPicked(i)}
            aria-label={region === 'hisui' && NOBLES[i] ? `${name}: Noble ${NOBLES[i].name}` : name}
          >
            {region === 'hisui' && NOBLES[i] ? (
              <img className="map-pin__noble" src={`${SPRITES}/${NOBLES[i].look}.png`} alt="" aria-hidden="true" />
            ) : (
              <span className="map-pin__ball" aria-hidden="true" />
            )}
            {picked === i && <span className="map-pin__name">{name}</span>}
          </button>
        ))}
        {reassembly && (
          <button
            type="button"
            className={`region-pin region-pin--origin is-next${picked === 'reassembly' ? ' is-picked' : ''}`}
            style={pct(286, 152)}
            onClick={() => setPicked('reassembly')}
            aria-label="Zygarde Reassembly Unit"
          >
            <span aria-hidden="true">⬢</span>
            {picked === 'reassembly' && <span className="map-pin__name">Reassembly Unit</span>}
          </button>
        )}
        {trials.map((id) => (
          <button
            key={id}
            type="button"
            className={`region-pin region-pin--origin${nobles[id] === 'caught' ? ' is-won' : ' is-next'}${picked === id ? ' is-picked' : ''}${edge(TRIALS[id].at[0])}`}
            style={pct(...TRIALS[id].at)}
            onClick={() => setPicked(id)}
            aria-label={`${TRIALS[id].place}: ${TRIALS[id].name}`}
          >
            <span aria-hidden="true">✦</span>
            {picked === id && <span className="map-pin__name">{TRIALS[id].place}</span>}
          </button>
        ))}
        {hall && (
          <button
            type="button"
            className={`region-pin region-pin--origin${nobles.origin === 'caught' ? ' is-won' : ' is-next'}${picked === 'origin' ? ' is-picked' : ''}`}
            style={pct(146, 78)}
            onClick={() => setPicked('origin')}
            aria-label="Hall of Origin: Arceus"
          >
            <span aria-hidden="true">✦</span>
            {picked === 'origin' && <span className="map-pin__name">Hall of Origin</span>}
          </button>
        )}
        {map.league && (
          <button
            type="button"
            className={`region-pin region-pin--league${open ? ' is-next' : ' is-locked'}${progress.champion ? ' is-won' : ''}${picked === 'league' ? ' is-picked' : ''}${edge(map.league[0])}`}
            style={pct(map.league[0], map.league[1])}
            onClick={() => setPicked('league')}
            aria-label={`${map.league[2]}: the Pokémon League`}
          >
            <span aria-hidden="true">{reigning ? '👑' : '🏰'}</span>
            {picked === 'league' && <span className="map-pin__name">{map.league[2]}</span>}
          </button>
        )}

        {/* you are here (your partner) */}
        {partner && (
          <img
            className="map-partner"
            src={sprite(partner)}
            alt=""
            crossOrigin="anonymous"
            style={{ '--x0': pct(here[0], here[1]).left, '--y0': pct(here[0], here[1]).top }}
          />
        )}
      </div>

      <div className="map-card region-map__card">{card}</div>

      <div className="region-map__actions">
        <button type="button" className="region-map__world" onClick={onWorldMap} disabled={disabled}>
          🌍 World Map
        </button>
        <button
          type="button"
          className="adventure__go region-map__scan"
          onClick={onScan}
          disabled={disabled || resting}
          data-sfx="off"
        >
          {resting ? 'Resting…' : '🔍 Scan for Pokémon'}
        </button>
      </div>
    </div>
  )
}

// The Zygarde Reassembly Unit (Alola): spend Zygarde Cells found in Kalos to change your Zygarde —
// 50 for its 50% Forme, 100 for the Power Construct ability (so it can Mega Evolve with the Zygardite)
const CELLS_FOR_50 = 50
const CELLS_FOR_POWER_CONSTRUCT = 100
function ReassemblyCard() {
  const bag = useBag()
  const partner = usePartner()
  const box = useBox()
  const zygarde = [partner, ...box].find((p) => p?.id === ZYGARDE) ?? null
  const cells = bag.items['zygarde-cell'] ?? 0
  const tenPercent = zygarde?.form === 10181
  const powerConstruct = zygarde?.ability === 'power-construct'
  const spend = (n, changes) => {
    if (!zygarde || !spendItems('zygarde-cell', n)) return sfxGrumble()
    updateOwned(zygarde.uid, changes)
    sfxEvolveDone()
  }
  return (
    <>
      <img className="map-card__noble" src={`${SPRITES}/${zygarde?.form ?? ZYGARDE}.png`} alt="" width="58" height="58" />
      <div className="map-card__text">
        <b>Reassembly Unit</b>
        <span>
          Zygarde Cells: <b>{cells}</b>
        </span>
        <small>
          {!zygarde
            ? 'Bring your Zygarde (in your team or PC Box).'
            : `Your Zygarde: ${tenPercent ? '10%' : '50%'} Forme · ${powerConstruct ? 'Power Construct (can Mega Evolve)' : 'Aura Break'}`}
        </small>
        {zygarde && (
          <span className="reassembly__actions">
            {tenPercent && (
              <button type="button" onClick={() => spend(CELLS_FOR_50, { form: null })} disabled={cells < CELLS_FOR_50}>
                50% Forme · {CELLS_FOR_50} Cells
              </button>
            )}
            {!powerConstruct && (
              <button
                type="button"
                onClick={() => spend(CELLS_FOR_POWER_CONSTRUCT, { ability: 'power-construct' })}
                disabled={cells < CELLS_FOR_POWER_CONSTRUCT}
              >
                Power Construct · {CELLS_FOR_POWER_CONSTRUCT} Cells
              </button>
            )}
            {!tenPercent && powerConstruct && <small>✓ Fully reassembled!</small>}
          </span>
        )}
      </div>
    </>
  )
}
