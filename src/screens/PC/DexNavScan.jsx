import TrainerSprite from '../../components/TrainerSprite.jsx'
import { SPRITES } from '../../lib/pokeapi.js'

// Scanning, like the DexNav (Omega Ruby / Alpha Sapphire): the field becomes a top-down map of
// the region — its battle scene's landmarks seen from above (Kanto's red-roofed town and cave,
// Johto's Bell Tower and gate, Hoenn's volcano, Sinnoh's snowy Mount Coronet, Unova's city and
// bridge, Kalos's lattice tower, Alola's beach, Galar's stadium, Paldea's crater…) — with the
// region's Pokémon wandering around. A magnifying glass with a red reticle searches across the map and locks onto the one
// you'll meet (or onto empty grass when nothing's there). Covers the whole field, on top.

const gif = (id) => `${SPRITES}/other/showdown/${id}.gif`
const png = (id) => `${SPRITES}/${id}.png`

// each region's colours: [grass, tall grass, tall grass dark, water]
const PALETTES = {
  kanto: ['#8fd16a', '#4fa83d', '#2f7a2a', '#4fa3e8'],
  johto: ['#b9c96a', '#8aa63a', '#5e7a22', '#5aa0d8'],
  hoenn: ['#5fcf6e', '#2fa84a', '#1d7a35', '#1f9fd6'],
  sinnoh: ['#eef4fb', '#9cc4a8', '#5a8a6a', '#9cc0d8'],
  hisui: ['#9fc27a', '#6f9a4a', '#4a6a30', '#7aa8b8'],
  unova: ['#7fbf6a', '#4f9a40', '#336b2a', '#3c6e9e'],
  kalos: ['#a8e092', '#6cbf5c', '#45903c', '#6ab4ea'],
  alola: ['#f4dfa6', '#5ccf6a', '#2f9a48', '#22c1c3'],
  galar: ['#86b96c', '#5b9748', '#3c6e30', '#5a87b0'],
  paldea: ['#d8c27a', '#a9ae55', '#76802f', '#4aa8e0'],
}

// ---------- top-down pieces (the same landmarks as each region's battle scene, seen from above) ----------
const TopTree = ({ x, y, r = 10, leaf = '#2e7d32' }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx="2" cy={r * 0.9} rx={r * 0.9} ry={r * 0.3} fill="#000" opacity="0.15" />
    <circle r={r} fill={leaf} />
    <circle cx={-r * 0.35} cy={-r * 0.35} r={r * 0.4} fill="#fff" opacity="0.2" />
  </g>
)
const TopPine = ({ x, y, r = 9, leaf = '#2d5e3e', snow = false }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx="2" cy={r} rx={r * 0.8} ry={r * 0.3} fill="#000" opacity="0.15" />
    <path d={`M0 ${-r} L${r} ${r * 0.8} L${-r} ${r * 0.8} Z`} fill={leaf} />
    <path d={`M0 ${-r * 0.4} L${r * 0.7} ${r * 0.8} L${-r * 0.7} ${r * 0.8} Z`} fill="#000" opacity="0.12" />
    {snow && <path d={`M0 ${-r} L${r * 0.45} ${-r * 0.1} L${-r * 0.45} ${-r * 0.1} Z`} fill="#fff" />}
  </g>
)
const TopPalm = ({ x, y, r = 11 }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cx="3" cy={r * 0.8} rx={r} ry={r * 0.3} fill="#000" opacity="0.15" />
    {[0, 72, 144, 216, 288].map((a) => (
      <path key={a} d={`M0 0 q${r * 0.5} ${-r * 0.4} ${r} 0`} stroke="#2e9e50" strokeWidth="4" strokeLinecap="round" fill="none" transform={`rotate(${a})`} />
    ))}
    <circle r="2.5" fill="#8a5a32" />
  </g>
)
const House = ({ x, y, w = 18, h = 14, roof = '#e05a4e', wall = '#f4efe6' }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="2" y="3" width={w} height={h} fill="#000" opacity="0.15" />
    <rect width={w} height={h} fill={wall} stroke="#3b0a10" strokeOpacity="0.4" />
    <path d={`M0 0 H${w} L${w / 2} ${h * 0.55} Z M0 ${h} H${w} L${w / 2} ${h * 0.45} Z`} fill={roof} />
    <path d={`M0 0 L${w / 2} ${h / 2} L${w} 0`} fill="none" stroke="#000" strokeOpacity="0.15" />
  </g>
)
const TallGrass = ({ region, patches }) =>
  patches.map(([x, y, w, h], i) => (
    <rect key={i} x={x} y={y} width={w} height={h} rx="6" fill={`url(#dexnav-tall-${region})`} stroke="#000" strokeOpacity="0.12" />
  ))
const Water = ({ region, d }) => <path d={d} fill={`url(#dexnav-water-${region})`} stroke="#fff" strokeOpacity="0.7" strokeWidth="2" className="dexnav__water" />
const Path = ({ d, color = '#e8d49a', width = 20 }) => (
  <>
    <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />
    <path d={d} fill="none" stroke="#000" strokeOpacity="0.07" strokeWidth={width + 2} strokeDasharray="2 10" />
  </>
)
const Smoke = ({ x, y }) => (
  <g className="dexnav__smoke" fill="#bbb" opacity="0.8">
    <circle cx={x} cy={y} r="5" />
    <circle cx={x + 6} cy={y - 7} r="6" />
    <circle cx={x + 14} cy={y - 14} r="7" />
  </g>
)

// Trees along the map's edges (above and below its 320×200 box), in the region's kind of tree —
// not where the sea, a mountain or a city already runs off the edge
const EDGES = {
  kanto: { top: false, tree: '#2f8a3c' },
  johto: { tree: '#e2722f' },
  hoenn: { bottom: false, kind: 'palm' },
  sinnoh: { top: false, kind: 'snowpine' },
  hisui: { kind: 'pine', tree: '#3d5e33' },
  unova: { top: false, tree: '#356b3a' },
  kalos: { tree: '#45903c' },
  alola: { top: false, kind: 'palm' },
  galar: { tree: '#36643a' },
  paldea: { tree: '#7a8f4a' },
}
function Border({ region }) {
  const edge = EDGES[region] ?? {}
  const rows = [edge.top !== false && [-24, -48], edge.bottom !== false && [226, 250]].filter(Boolean)
  return rows.flatMap((ys) =>
    ys.flatMap((y, row) =>
      Array.from({ length: 15 }, (_, i) => {
        const x = -60 + i * 30 + (row ? 15 : 0)
        const key = `${y}-${i}`
        if (edge.kind === 'palm') return <TopPalm key={key} x={x} y={y} />
        if (edge.kind === 'snowpine' || edge.kind === 'pine')
          return <TopPine key={key} x={x} y={y} r={11} snow={edge.kind === 'snowpine'} leaf={edge.tree ?? '#2d5e3e'} />
        return <TopTree key={key} x={x} y={y} r={12} leaf={edge.tree} />
      }),
    ),
  )
}

// ---------- each region's map ----------
const MAPS = {
  // forests, a coastal town with red roofs, a cave, a dirt route
  kanto: (r) => (
    <>
      <Water region={r} d="M-90 -100 H410 V22 Q240 34 160 24 Q80 14 -90 28 Z" />
      <Path d="M-90 130 C 60 110, 110 150, 170 125 S 280 80, 410 96" />
      <TallGrass region={r} patches={[[24, 60, 70, 40], [190, 130, 80, 44], [120, 150, 50, 30]]} />
      {[[210, 40], [232, 40], [254, 40], [210, 60], [254, 60]].map(([x, y]) => (
        <House key={`${x}${y}`} x={x} y={y} />
      ))}
      <g transform="translate(290 150)">
        <ellipse rx="26" ry="18" fill="#8c7a6a" />
        <ellipse cx="-4" cy="4" rx="9" ry="6" fill="#3a2e26" />
      </g>
      {[10, 30, 50, 70, 90, 110, 130].map((x, i) => (
        <TopTree key={x} x={x} y={i % 2 ? 182 : 190} leaf={i % 2 ? '#2f8a3c' : '#3d9d48'} />
      ))}
      <TopTree x="150" y="60" r="12" />
      <TopTree x="170" y="78" />
    </>
  ),
  // autumn fields, crop rows, the Bell Tower and a red gate
  johto: (r) => (
    <>
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x="20" y={20 + i * 10} width="90" height="5" fill="#9cad55" />
      ))}
      <Path d="M-90 100 C 80 90, 140 120, 200 100 S 300 110, 410 100" color="#e3c88e" />
      <g transform="translate(250 45)">
        {[26, 20, 14, 8].map((s, i) => (
          <rect key={s} x={-s} y={-s} width={s * 2} height={s * 2} transform="rotate(45)" fill={['#4a2a20', '#7a3b2a', '#4a2a20', '#7a3b2a'][i]} />
        ))}
        <circle r="3" fill="#ffd23f" />
      </g>
      <g transform="translate(150 140)" fill="#d8402f">
        <rect x="-18" y="-3" width="36" height="6" rx="2" />
        <rect x="-14" y="-4" width="5" height="8" fill="#8a2a1f" />
        <rect x="9" y="-4" width="5" height="8" fill="#8a2a1f" />
      </g>
      <TallGrass region={r} patches={[[30, 120, 80, 50], [200, 130, 90, 40]]} />
      {[[140, 20], [170, 30], [300, 120], [20, 180], [300, 185], [180, 185]].map(([x, y], i) => (
        <TopTree key={x} x={x} y={y} r={11} leaf={['#e2722f', '#c94f2a', '#f0a030'][i % 3]} />
      ))}
    </>
  ),
  // the open sea and a beach, a smoking volcano, rainforest and palms
  hoenn: (r) => (
    <>
      <Water region={r} d="M-90 140 Q80 120 150 160 T410 150 V300 H-90 Z" />
      <path d="M-90 140 Q80 120 150 160 T410 150" fill="none" stroke="#f0dc9a" strokeWidth="8" />
      <g transform="translate(240 50)">
        <circle r="38" fill="#8a5a4a" />
        <circle r="24" fill="#a3705e" />
        <circle r="10" fill="#e8452c" />
        <circle r="5" fill="#ffb13b" />
      </g>
      <Smoke x="248" y="40" />
      <TallGrass region={r} patches={[[30, 60, 90, 44], [140, 90, 60, 36]]} />
      {[[16, 20], [40, 14], [64, 22], [90, 12], [120, 20]].map(([x, y]) => (
        <TopTree key={x} x={x} y={y} r={13} leaf="#1f7a3a" />
      ))}
      <TopPalm x="30" y="120" />
      <TopPalm x="300" y="120" />
      <TopPalm x="180" y="140" r={9} />
    </>
  ),
  // snow, pine woods, a frozen pond and the rocky ridge of Mount Coronet
  sinnoh: (r) => (
    <>
      <path d="M60 -100 L60 -10 L150 40 L200 20 L250 60 L410 30 V-100 Z" fill="#8a9bb8" />
      <path d="M140 -100 L140 -10 L160 20 L180 8 L200 20 L220 -10 L220 -100 Z" fill="#fff" />
      <ellipse cx="80" cy="130" rx="44" ry="22" fill="#cfe6f2" stroke="#9cc0d8" strokeWidth="3" />
      <path d="M60 126 l20 6 M86 120 l16 10" stroke="#fff" strokeWidth="2" />
      <Path d="M-90 70 C 60 80, 140 60, 200 90 S 280 150, 410 140" color="#d6dfe8" />
      <TallGrass region={r} patches={[[200, 120, 80, 40], [20, 30, 60, 30]]} />
      {[[10, 180], [34, 186], [150, 180], [176, 186], [300, 100], [310, 180], [250, 186]].map(([x, y]) => (
        <TopPine key={`${x}${y}`} x={x} y={y} r={11} snow />
      ))}
      <g className="dexnav__snow" fill="#fff">
        {[20, 70, 120, 170, 220, 270, 310].map((x, i) => (
          <circle key={x} cx={x} cy={(i * 37) % 160} r="1.8" />
        ))}
      </g>
    </>
  ),
  // untamed and misty: marsh reeds, dark pines, an old wooden gate
  hisui: (r) => (
    <>
      <Water region={r} d="M180 120 Q220 100 280 116 Q330 130 320 170 Q270 200 210 180 Q170 160 180 120 Z" />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d={`M${190 + i * 10} ${170 + (i % 3) * 6} l${i % 2 ? 3 : -3} -12`} stroke="#5f8a45" strokeWidth="2.5" />
      ))}
      <Path d="M-90 110 C 40 100, 90 130, 150 110 S 220 50, 410 60" color="#d8c398" width={16} />
      <g transform="translate(60 40)" fill="#6b5a44">
        <rect x="-16" y="-3" width="32" height="5" />
        <rect x="-14" y="-5" width="5" height="9" />
        <rect x="9" y="-5" width="5" height="9" />
      </g>
      <TallGrass region={r} patches={[[20, 130, 80, 46], [120, 20, 70, 40]]} />
      {[[10, 20], [26, 70], [220, 20], [250, 30], [290, 20], [130, 180], [160, 190]].map(([x, y]) => (
        <TopPine key={`${x}${y}`} x={x} y={y} r={12} leaf="#3d5e33" />
      ))}
      <rect x="-80" y="-90" width="480" height="380" fill="#f4f1e0" opacity="0.22" className="dexnav__mist" />
    </>
  ),
  // a big city: streets, rooftops with lit windows, a river and its red bridge, a park
  unova: (r) => (
    <>
      <rect x="-90" y="-100" width="280" height="200" fill="#8f98a8" />
      {[[10, 6], [52, 6], [94, 6], [136, 6], [10, 52], [52, 52], [136, 52]].map(([x, y]) => (
        <g key={`${x}${y}`}>
          <rect x={x} y={y} width="36" height="38" fill="#4a4f78" stroke="#2b2d52" strokeWidth="2" />
          {[0, 1, 2].map((i) => (
            <rect key={i} x={x + 5 + i * 10} y={y + 8 + (i % 2) * 12} width="5" height="5" fill="#ffd979" />
          ))}
        </g>
      ))}
      <path d="M-90 48 H190 M48 -100 V100 M90 -100 V100 M132 -100 V100 M6 -100 V100 M-90 2 H190" stroke="#d9d0b8" strokeWidth="3" strokeDasharray="6 5" />
      <Water region={r} d="M200 -100 H250 Q240 100 260 300 H210 Q190 100 200 -100 Z" />
      <rect x="190" y="70" width="80" height="12" fill="#c0392b" />
      <rect x="190" y="73" width="80" height="6" fill="#e05a4e" />
      <TallGrass region={r} patches={[[20, 130, 90, 50], [280, 110, 40, 60]]} />
      {[[140, 130], [160, 160], [130, 186], [290, 20], [300, 50]].map(([x, y]) => (
        <TopTree key={`${x}${y}`} x={x} y={y} r={10} leaf="#356b3a" />
      ))}
    </>
  ),
  // flower fields, hedges, the lattice tower and domed buildings
  kalos: (r) => (
    <>
      <g transform="translate(240 50)">
        <rect x="-22" y="-22" width="44" height="44" fill="#8a7f9e" />
        <path d="M-22 -22 L22 22 M22 -22 L-22 22 M0 -22 V22 M-22 0 H22" stroke="#5f5674" strokeWidth="2.5" />
        <rect x="-6" y="-6" width="12" height="12" fill="#b7a98e" />
      </g>
      {[[150, 30], [170, 64]].map(([x, y]) => (
        <g key={x}>
          <rect x={x - 16} y={y - 12} width="32" height="24" fill="#e8dfd2" />
          <circle cx={x} cy={y} r="10" fill="#7aa0c8" />
        </g>
      ))}
      <Path d="M-90 100 C 80 120, 160 90, 230 110 S 300 140, 410 130" color="#f0e0b0" />
      {Array.from({ length: 60 }, (_, i) => (
        <circle key={i} cx={(i * 53) % 320} cy={120 + ((i * 31) % 80)} r="2.4" fill={['#ff8fb1', '#ffd23f', '#fff', '#c39bff'][i % 4]} />
      ))}
      <TallGrass region={r} patches={[[20, 20, 80, 50], [200, 140, 70, 40]]} />
      <path d="M0 178 H120 M200 186 H320" stroke="#45903c" strokeWidth="9" strokeLinecap="round" />
    </>
  ),
  // turquoise sea, a sandy beach, palms, pink flowers and a little island
  alola: (r) => (
    <>
      <Water region={r} d="M-90 -100 H410 V60 Q240 80 160 64 Q80 50 -90 72 Z" />
      <path d="M-90 72 Q80 50 160 64 Q240 80 410 60" fill="none" stroke="#fff" strokeWidth="3" opacity="0.8" />
      <g transform="translate(250 24)">
        <ellipse rx="26" ry="14" fill="#f4dfa6" />
        <ellipse rx="18" ry="9" fill="#4a8a4a" />
      </g>
      <TallGrass region={r} patches={[[30, 110, 80, 44], [200, 130, 90, 40]]} />
      <TopPalm x="20" y="90" r={13} />
      <TopPalm x="150" y="96" />
      <TopPalm x="300" y="100" r={13} />
      <TopPalm x="160" y="180" />
      {[[120, 150], [140, 160], [270, 186]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="3.5" fill="#ff7aa8" />
      ))}
    </>
  ),
  // the wild area's stone walls, a stadium, a factory with smoking chimneys
  galar: (r) => (
    <>
      <g transform="translate(250 60)">
        <ellipse rx="50" ry="34" fill="#c9cdd6" stroke="#7a7f8a" strokeWidth="2" />
        <ellipse rx="34" ry="20" fill="#5fae4f" />
        <path d="M0 -20 V20" stroke="#fff" strokeWidth="1.5" />
        <circle r="6" fill="none" stroke="#fff" strokeWidth="1.5" />
        <ellipse rx="50" ry="34" fill="none" stroke="#e8452c" strokeWidth="3" strokeDasharray="10 6" />
      </g>
      <g transform="translate(30 20)">
        <rect width="46" height="34" fill="#6d6d78" />
        <circle cx="12" cy="8" r="5" fill="#4a4a54" />
        <circle cx="30" cy="10" r="5" fill="#4a4a54" />
      </g>
      <Smoke x="44" y="20" />
      <path d="M-90 110 Q80 96 170 108 M120 290 Q200 150 410 160" stroke="#a7a49a" strokeWidth="6" fill="none" strokeDasharray="7 3" />
      <TallGrass region={r} patches={[[20, 130, 90, 44], [150, 70, 50, 36]]} />
      {[[100, 30], [120, 50], [300, 140], [280, 186]].map(([x, y]) => (
        <TopTree key={`${x}${y}`} x={x} y={y} r={11} leaf="#36643a" />
      ))}
    </>
  ),
  // the giant crater, terracotta-roofed white houses, olive groves on dry plains
  paldea: (r) => (
    <>
      <g transform="translate(220 70)">
        <circle r="58" fill="#a37a5a" />
        <circle r="44" fill="#6e4a36" />
        <circle r="28" fill="#4a3022" />
        <circle r="44" fill="none" stroke="#d9a77a" strokeWidth="3" opacity="0.6" />
      </g>
      {[[20, 20], [44, 24], [20, 44], [56, 48]].map(([x, y]) => (
        <House key={`${x}${y}`} x={x} y={y} roof="#d0643a" wall="#fbf3e4" />
      ))}
      <Path d="M-90 120 C 60 100, 120 140, 180 150 S 280 170, 410 180" color="#ecd9a0" />
      <TallGrass region={r} patches={[[20, 140, 80, 40], [100, 80, 60, 34]]} />
      {[[140, 180], [170, 186], [300, 150], [10, 100], [290, 190]].map(([x, y]) => (
        <TopTree key={`${x}${y}`} x={x} y={y} r={9} leaf="#7a8f4a" />
      ))}
    </>
  ),
}

function MapSvg({ region }) {
  const [grass, tall, tallDark, water] = PALETTES[region] ?? PALETTES.kanto
  const draw = MAPS[region] ?? MAPS.kanto
  return (
    <svg className="dexnav__map" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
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
      {/* (the map is drawn past its 320×200 box too, so any screen shape is filled) */}
      <rect x="-80" y="-90" width="480" height="380" fill={grass} />
      <Border region={region} />
      {draw(region)}
      <rect x="-80" y="-90" width="480" height="380" fill="url(#dexnav-grid)" />
    </svg>
  )
}

/**
 * `critters`: [{ id, x, y }] wandering Pokémon (x, y in %); `target`: { id, x, y } the one you'll
 * meet, or { x, y } with no id when nothing's there; `path`: [{ x, y }, { x, y }] where the
 * magnifying glass looks before it locks on.
 */
// (`trainers`: [{ cls, x, y }] Trainers about — the target may be one: `target.trainer` is its class)
export default function DexNavScan({ region, regionName, time, critters, target, path, chain = 0, trainers = [] }) {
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
      {trainers.map((t, i) => (
        <span key={i} className="dexnav__trainer" style={{ left: `${t.x}%`, top: `${t.y}%` }}>
          <TrainerSprite cls={t.cls} size={46} />
        </span>
      ))}
      {target.trainer && (
        <span className="dexnav__trainer is-target" style={{ left: `${target.x}%`, top: `${target.y}%` }}>
          <TrainerSprite cls={target.trainer} size={46} />
        </span>
      )}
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
        {chain > 0 && <small>Chain {chain}</small>}
      </span>
      <span className="dexnav__place">
        {regionName} · {time === 'night' ? 'Night' : 'Day'}
      </span>
      <span className="dexnav__scan" />
    </div>
  )
}
