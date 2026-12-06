// Battle backgrounds for the Adventure, one per region (drawn in SVG, 400×300, scaled to fit).
// Each has a sky, distant landmarks in the region's style, ground, and the two battle
// platforms: the wild Pokémon's (top right) and your partner's (bottom left).

import { createContext, useContext } from "react";

// Parallax: the scene is drawn in bands — sky, horizon, ground — that sway at different
// speeds, like a camera slowly circling the battle. The battle platforms (and the ground right
// under them) stay put, so the Pokémon stay on them; the farther away, the more it moves.
const Moving = createContext(false);
const Night = createContext(false);

// The moon: drawn bright over the night tint (NightSky), or where a scene's sun is
const Moon = ({ x, y, r = 11 }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r * 1.4} fill="#fff6d6" opacity="0.22" />
    <circle r={r} fill="#fff6d6" />
    <circle cx={r * 0.45} cy={-r * 0.27} r={r * 0.86} fill="#24346a" />
  </g>
);

// A scene's sun — at night it isn't there (the moon is drawn in its place, see NightSky)
const Sun = (props) => (useContext(Night) ? null : <circle {...props} />);

// where each scene's sun is, so the moon rises there at night
const SUN_SPOTS = {
  johto: [320, 58, 16],
  alola: [60, 40, 14],
  paldea: [340, 38, 13],
};

const PLATFORM_SPOTS = (
  <>
    <ellipse cx="290" cy="156" rx="80" ry="20" />
    <ellipse cx="110" cy="270" rx="110" ry="28" />
  </>
);

const Platforms = ({ color, opacity }) =>
  useContext(Moving) ? null : (
    <PlatformShapes color={color} opacity={opacity} />
  );

const PlatformShapes = ({ color = "#000", opacity = 0.18 }) => (
  <>
    <ellipse cx="290" cy="158" rx="72" ry="15" fill={color} opacity={opacity} />
    <ellipse cx="290" cy="155" rx="62" ry="11" fill="#fff" opacity="0.18" />
    <ellipse
      cx="110"
      cy="272"
      rx="100"
      ry="22"
      fill={color}
      opacity={opacity}
    />
    <ellipse cx="110" cy="268" rx="86" ry="16" fill="#fff" opacity="0.18" />
  </>
);

const Sky = ({ id, top, bottom }) => (
  <>
    <defs>
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={top} />
        <stop offset="1" stopColor={bottom} />
      </linearGradient>
    </defs>
    <rect width="400" height="300" fill={`url(#${id})`} />
  </>
);

const Cloud = ({ x, y, s = 1, opacity = 0.9 }) => (
  <g
    transform={`translate(${x} ${y}) scale(${s})`}
    fill="#fff"
    opacity={opacity}
  >
    <ellipse cx="0" cy="0" rx="22" ry="9" />
    <ellipse cx="14" cy="-5" rx="14" ry="9" />
    <ellipse cx="-12" cy="-3" rx="11" ry="7" />
  </g>
);

const Tree = ({ x, y, s = 1, leaf = "#2f8a3c", trunk = "#6b4a2b" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-2" y="-4" width="4" height="10" fill={trunk} />
    <circle cx="0" cy="-12" r="11" fill={leaf} />
    <circle cx="-6" cy="-8" r="7" fill={leaf} />
    <circle cx="6" cy="-8" r="7" fill={leaf} />
  </g>
);

const Pine = ({ x, y, s = 1, leaf = "#2d5e3e", snow = false }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-2" y="-2" width="4" height="6" fill="#5a3d26" />
    <path
      d="M0 -34 L12 -12 L6 -12 L14 0 L-14 0 L-6 -12 L-12 -12 Z"
      fill={leaf}
    />
    {snow && (
      <path d="M0 -34 L6 -23 L2 -24 L0 -20 L-2 -24 L-6 -23 Z" fill="#fff" />
    )}
  </g>
);

const Palm = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 0 Q4 -20 2 -42" stroke="#8a5a32" strokeWidth="4" fill="none" />
    {[-60, -20, 20, 60, 160].map((a) => (
      <path
        key={a}
        d="M2 -42 q14 -6 26 4"
        stroke="#2e9e50"
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
        transform={`rotate(${a} 2 -42)`}
      />
    ))}
  </g>
);

function Kanto() {
  // classic forests, a coastal city, a cave, a simple dirt route
  return (
    <>
      <Sky id="sky-kanto" top="#8fd3ff" bottom="#dff3ff" />
      <Cloud x="70" y="30" />
      <Cloud x="300" y="22" s={0.8} />
      <rect y="92" width="400" height="12" fill="#4fa3e0" />
      <g fill="#c9d4e0">
        <rect x="250" y="70" width="14" height="24" />
        <rect x="266" y="62" width="12" height="32" />
        <rect x="280" y="74" width="16" height="20" />
        <rect x="298" y="66" width="10" height="28" />
      </g>
      <g fill="#e05a4e">
        <path d="M250 70 l7 -6 l7 6z" />
        <path d="M280 74 l8 -6 l8 6z" />
      </g>
      <path d="M330 104 Q360 60 400 70 L400 112 Z" fill="#8c7a6a" />
      <ellipse cx="372" cy="102" rx="12" ry="9" fill="#3a2e26" />
      <rect y="104" width="400" height="196" fill="#7ccf6a" />
      {[10, 34, 58, 82, 106, 130, 154, 178].map((x, i) => (
        <Tree
          key={x}
          x={x}
          y={112}
          s={1 + (i % 2) * 0.15}
          leaf={i % 2 ? "#2f8a3c" : "#3d9d48"}
        />
      ))}
      <path
        d="M180 300 Q230 210 260 170 L300 170 Q290 220 330 300 Z"
        fill="#d9b77a"
        opacity="0.55"
      />
      <Platforms color="#2b6b25" />
    </>
  );
}

function Johto() {
  // rural fields, temples and an ancient tower, autumn colours
  return (
    <>
      <Sky id="sky-johto" top="#ffb37a" bottom="#ffe6c2" />
      <Sun cx="320" cy="58" r="22" fill="#fff3c4" opacity="0.9" />
      <path
        d="M0 110 Q90 70 180 104 Q260 80 400 106 L400 120 L0 120 Z"
        fill="#c9845a"
        opacity="0.7"
      />
      <g transform="translate(70 30)" fill="#7a3b2a">
        {[0, 1, 2, 3, 4]
          .map((i) => (
            <g key={i} transform={`translate(0 ${i * 16})`}>
              <path
                d={`M${-14 + i * 2} 14 L0 ${2} L${14 - i * 2} 14 Z`}
                fill="#4a2a20"
              />
              <rect x={-9 + i * 1.5} y="12" width={18 - i * 3} height="6" />
            </g>
          ))
          .reverse()}
        <rect x="-1" y="-6" width="2" height="10" fill="#4a2a20" />
      </g>
      <g transform="translate(230 76)" fill="#d8402f">
        <rect x="-26" y="0" width="52" height="5" rx="2" />
        <rect x="-20" y="8" width="40" height="3" />
        <rect x="-18" y="5" width="4" height="30" />
        <rect x="14" y="5" width="4" height="30" />
      </g>
      <rect y="110" width="400" height="190" fill="#b9c96a" />
      {[16, 42, 330, 360, 388].map((x, i) => (
        <Tree
          key={x}
          x={x}
          y={120}
          s={1.1}
          leaf={["#e2722f", "#c94f2a", "#f0a030"][i % 3]}
        />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x="150"
          y={140 + i * 14}
          width="80"
          height="6"
          fill="#9cad55"
          opacity="0.6"
        />
      ))}
      <Platforms color="#6a6b2a" />
    </>
  );
}

function Hoenn() {
  // tropical, a smoking volcano, rainforest and the open sea
  return (
    <>
      <Sky id="sky-hoenn" top="#5cc8ff" bottom="#c8f0ff" />
      <Cloud x="60" y="26" s={0.9} />
      <path d="M190 104 L250 40 L270 40 L340 104 Z" fill="#8a5a4a" />
      <path d="M250 40 L270 40 L276 48 L244 48 Z" fill="#e8452c" />
      <g fill="#9e9e9e" opacity="0.8">
        <circle cx="262" cy="30" r="8" />
        <circle cx="270" cy="18" r="10" />
        <circle cx="282" cy="6" r="12" />
      </g>
      <rect y="96" width="400" height="16" fill="#1f9fd6" />
      <path
        d="M0 98 q10 -3 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0"
        stroke="#bff0ff"
        strokeWidth="1.5"
        fill="none"
      />
      <rect y="110" width="400" height="190" fill="#4cbf60" />
      {[0, 22, 44, 66].map((x) => (
        <ellipse key={x} cx={x + 10} cy="114" rx="18" ry="12" fill="#1f7a3a" />
      ))}
      <Palm x="30" y="140" s={1.2} />
      <Palm x="370" y="132" />
      <Palm x="345" y="138" s={0.8} />
      <Platforms color="#1d6e2f" />
    </>
  );
}

function Sinnoh({ ancient = false }) {
  // snowy mountains with Mount Coronet in the middle, pine woods, marsh; Hisui: untamed & misty
  const sky = ancient ? ["#c9d8c4", "#eef2e2"] : ["#a9c8ee", "#eef5ff"];
  return (
    <>
      <Sky
        id={ancient ? "sky-hisui" : "sky-sinnoh"}
        top={sky[0]}
        bottom={sky[1]}
      />
      <path
        d="M0 112 L60 66 L110 100 L170 30 L200 18 L230 30 L290 96 L340 60 L400 100 L400 120 L0 120 Z"
        fill={ancient ? "#7d8a76" : "#8a9bb8"}
      />
      <path d="M170 30 L200 18 L230 30 L214 40 L200 32 L186 42 Z" fill="#fff" />
      <path
        d="M60 66 L74 76 L60 74 L48 76 Z M340 60 L352 70 L338 68 L328 70 Z"
        fill="#fff"
      />
      {ancient && (
        <>
          <rect width="400" height="120" fill="#f4f1e0" opacity="0.35" />
          <g fill="#6b5a44">
            <rect x="300" y="96" width="3" height="18" />
            <rect x="320" y="94" width="3" height="20" />
            <rect x="296" y="100" width="30" height="3" />
          </g>
        </>
      )}
      <rect
        y="112"
        width="400"
        height="188"
        fill={ancient ? "#8fb76a" : "#eef4fb"}
      />
      {[8, 30, 52, 350, 374].map((x, i) => (
        <Pine
          key={x}
          x={x}
          y={130}
          s={1 + (i % 2) * 0.2}
          snow={!ancient}
          leaf={ancient ? "#3d5e33" : "#2d5e3e"}
        />
      ))}
      {ancient ? (
        [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <path
            key={i}
            d={`M${140 + i * 14} 300 q4 -30 ${i % 2 ? 8 : -6} -46`}
            stroke="#5f8a45"
            strokeWidth="3"
            fill="none"
          />
        ))
      ) : (
        <>
          <ellipse
            cx="200"
            cy="200"
            rx="40"
            ry="8"
            fill="#9cc0d8"
            opacity="0.6"
          />
          <ellipse
            cx="350"
            cy="220"
            rx="30"
            ry="6"
            fill="#9cc0d8"
            opacity="0.6"
          />
          {[30, 90, 150, 260, 330, 380].map((x, i) => (
            <circle
              key={x}
              cx={x}
              cy={20 + ((i * 37) % 80)}
              r="1.6"
              fill="#fff"
            />
          ))}
        </>
      )}
      <Platforms color={ancient ? "#3d5e33" : "#6f86a6"} />
    </>
  );
}

function Unova() {
  // a huge modern city at dusk, a long bridge over the river
  return (
    <>
      <Sky id="sky-unova" top="#3b3f78" bottom="#f29a6b" />
      <g fill="#2b2d52">
        {[
          [0, 50, 30],
          [32, 30, 24],
          [58, 60, 20],
          [80, 22, 18],
          [100, 44, 26],
          [128, 12, 16],
          [146, 38, 22],
          [170, 54, 20],
          [192, 26, 18],
          [212, 46, 24],
          [238, 34, 20],
        ].map(([x, top, w]) => (
          <rect key={x} x={x} y={top} width={w} height={106 - top} />
        ))}
      </g>
      <g fill="#ffd979" opacity="0.8">
        {Array.from({ length: 40 }, (_, i) => (
          <rect
            key={i}
            x={6 + ((i * 37) % 250)}
            y={40 + ((i * 23) % 60)}
            width="3"
            height="3"
          />
        ))}
      </g>
      <rect y="100" width="400" height="12" fill="#3c6e9e" />
      <g stroke="#c0392b" strokeWidth="3" fill="none">
        <path d="M250 100 L270 50 L290 100 M330 100 L350 50 L370 100" />
        <path d="M250 96 Q310 62 350 52 Q375 62 400 80" strokeWidth="1.5" />
        <path d="M240 100 L400 100" strokeWidth="4" />
      </g>
      <rect y="112" width="400" height="188" fill="#8fa3a8" />
      <rect y="112" width="400" height="188" fill="#6fb35e" opacity="0.65" />
      <path
        d="M0 140 L400 128"
        stroke="#e8e2cf"
        strokeWidth="4"
        strokeDasharray="14 10"
        opacity="0.6"
      />
      <Platforms color="#3c4d4f" />
    </>
  );
}

function Kalos() {
  // elegant city with a lattice tower and domes, rolling countryside full of flowers
  return (
    <>
      <Sky id="sky-kalos" top="#b9d6ff" bottom="#fde8f0" />
      <Cloud x="320" y="34" s={0.9} />
      <g fill="#8a7f9e">
        <path d="M120 106 L136 20 L144 20 L160 106 L150 106 L140 60 L130 106 Z" />
        <rect x="126" y="70" width="28" height="3" />
        <rect x="131" y="48" width="18" height="2.5" />
        <rect x="138" y="10" width="4" height="12" />
      </g>
      <g fill="#e8dfd2">
        <rect x="200" y="74" width="70" height="32" />
        <rect x="280" y="80" width="50" height="26" />
      </g>
      <path d="M215 74 a20 20 0 0 1 40 0 Z" fill="#7aa0c8" />
      <path d="M290 80 a15 15 0 0 1 30 0 Z" fill="#7aa0c8" />
      <g fill="#b7a98e">
        {[206, 220, 234, 248, 262, 286, 300, 314].map((x) => (
          <rect key={x} x={x} y="86" width="5" height="10" />
        ))}
      </g>
      <path
        d="M0 116 Q100 98 200 112 Q300 96 400 112 L400 300 L0 300 Z"
        fill="#9fd98a"
      />
      <path
        d="M0 150 Q120 128 240 146 Q320 134 400 146 L400 300 L0 300 Z"
        fill="#88cc72"
      />
      {Array.from({ length: 28 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 53) % 400}
          cy={130 + ((i * 31) % 150)}
          r="2.6"
          fill={["#ff8fb1", "#ffd23f", "#fff", "#c39bff"][i % 4]}
        />
      ))}
      <Platforms color="#4f8a45" />
    </>
  );
}

function Alola() {
  // tropical islands: turquoise sea, a distant volcano island, beach and palms
  return (
    <>
      <Sky id="sky-alola" top="#4cc3ff" bottom="#d6f5ff" />
      <Sun cx="60" cy="40" r="18" fill="#fff6b0" />
      <Cloud x="250" y="30" s={1.1} />
      <rect y="78" width="400" height="44" fill="#22c1c3" />
      <rect y="78" width="400" height="10" fill="#1aa0b8" />
      <path d="M250 82 L290 52 L306 52 L350 82 Z" fill="#4a8a4a" />
      <path d="M290 52 L306 52 L302 58 L294 58 Z" fill="#7a5a3a" />
      <path d="M40 84 Q70 70 100 84 Z" fill="#4a8a4a" />
      <path d="M0 120 Q200 106 400 120 L400 300 L0 300 Z" fill="#f4dfa6" />
      <path
        d="M0 120 Q200 106 400 120"
        stroke="#fff"
        strokeWidth="3"
        fill="none"
        opacity="0.8"
      />
      <Palm x="24" y="170" s={1.4} />
      <Palm x="380" y="160" s={1.2} />
      {[150, 210, 260].map((x) => (
        <circle key={x} cx={x} cy="230" r="3" fill="#ff7aa8" />
      ))}
      <Platforms color="#a98a4a" />
    </>
  );
}

function Galar() {
  // overcast skies, rolling wild area with stone walls, factory chimneys and a stadium
  return (
    <>
      <Sky id="sky-galar" top="#9fb1c2" bottom="#e4e9ee" />
      <Cloud x="80" y="30" s={1.4} opacity={0.75} />
      <Cloud x="300" y="24" s={1.2} opacity={0.75} />
      <g fill="#6d6d78">
        <rect x="20" y="60" width="44" height="46" />
        <rect x="26" y="34" width="6" height="28" />
        <rect x="44" y="40" width="6" height="22" />
      </g>
      <g fill="#9b9ba6" opacity="0.7">
        <circle cx="30" cy="26" r="6" />
        <circle cx="36" cy="16" r="8" />
        <circle cx="48" cy="32" r="5" />
      </g>
      <path d="M230 106 Q230 70 290 70 Q350 70 350 106 Z" fill="#c9cdd6" />
      <path
        d="M236 92 Q290 80 344 92"
        stroke="#e8452c"
        strokeWidth="4"
        fill="none"
      />
      {[244, 264, 284, 304, 324].map((x) => (
        <rect key={x} x={x} y="66" width="2" height="10" fill="#7a7f8a" />
      ))}
      <path
        d="M0 112 Q100 92 200 108 Q300 90 400 106 L400 300 L0 300 Z"
        fill="#7fb466"
      />
      <path
        d="M0 160 Q120 140 260 156 Q340 146 400 156 L400 300 L0 300 Z"
        fill="#6aa553"
      />
      <path
        d="M0 132 Q80 122 170 130"
        stroke="#a7a49a"
        strokeWidth="5"
        fill="none"
        strokeDasharray="6 3"
      />
      <path
        d="M220 176 Q320 160 400 170"
        stroke="#a7a49a"
        strokeWidth="5"
        fill="none"
        strokeDasharray="6 3"
      />
      <Platforms color="#3f6a33" />
    </>
  );
}

function Paldea() {
  // a giant central crater on the horizon, terracotta-roofed town, olive groves, dry plains
  return (
    <>
      <Sky id="sky-paldea" top="#7cc9ff" bottom="#fff0d6" />
      <Sun cx="340" cy="38" r="16" fill="#fff1a8" />
      <path d="M90 106 Q100 60 200 56 Q300 60 310 106 Z" fill="#a37a5a" />
      <path d="M130 106 Q150 80 200 78 Q250 80 270 106 Z" fill="#6e4a36" />
      <ellipse cx="200" cy="76" rx="70" ry="8" fill="#d9a77a" opacity="0.6" />
      <g>
        {[
          [10, 84],
          [34, 90],
          [56, 86],
          [340, 88],
          [364, 84],
        ].map(([x, y]) => (
          <g key={x}>
            <rect x={x} y={y} width="20" height={106 - y} fill="#fbf3e4" />
            <path d={`M${x - 2} ${y} l12 -8 l12 8 z`} fill="#d0643a" />
          </g>
        ))}
      </g>
      <rect y="106" width="400" height="194" fill="#d8c27a" />
      <path d="M0 150 Q150 130 400 150 L400 300 L0 300 Z" fill="#c6b064" />
      {[40, 90, 330, 375].map((x) => (
        <Tree key={x} x={x} y={150} s={0.9} leaf="#7a8f4a" trunk="#5a4a33" />
      ))}
      <Platforms color="#7a6a33" />
    </>
  );
}

const SCENES = {
  kanto: Kanto,
  johto: Johto,
  hoenn: Hoenn,
  sinnoh: Sinnoh,
  hisui: () => <Sinnoh ancient />,
  unova: Unova,
  kalos: Kalos,
  alola: Alola,
  galar: Galar,
  paldea: Paldea,
};

// the bands: [name, top, bottom] in scene units (the horizon is around y 100–120)
const BANDS = [
  ["far", 0, 102],
  ["mid", 102, 140],
  ["near", 140, 300],
];

// Night: a starry sky with a moon (swaying with the far layer) and the whole scene dimmed blue.
const STARS = Array.from({ length: 34 }, (_, i) => {
  const x = (i * 97 + 13) % 400;
  const y = 6 + ((i * 53) % 88);
  return { x, y, r: i % 5 === 0 ? 1.6 : 1, delay: (i % 7) * 0.45 };
});

function NightSky({ region }) {
  const [mx, my, mr] = SUN_SPOTS[region] ?? [92, 34, 11];
  return (
    <g clipPath="url(#band-far)">
      <g className="scene-layer scene-layer--far">
        {STARS.map((star, i) => (
          <circle
            key={i}
            className="scene-star"
            cx={star.x}
            cy={star.y}
            r={star.r}
            fill="#fff"
            style={{ animationDelay: `${star.delay}s` }}
          />
        ))}
        <Moon x={mx} y={my} r={mr} />
      </g>
    </g>
  );
}

/** `time`: 'day' or 'night' (your device's clock). */
export default function RegionScene({ region, time = "day" }) {
  const Scene = SCENES[region] ?? Kanto;
  return (
    <svg
      className={`field__scene is-${time}`}
      viewBox="0 0 400 300"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        {BANDS.map(([name, top, bottom]) => (
          <clipPath key={name} id={`band-${name}`}>
            {/* a little overlap so no gap shows between bands */}
            <rect x="-40" y={top - 1} width="480" height={bottom - top + 2} />
          </clipPath>
        ))}
        <clipPath id="band-platforms">{PLATFORM_SPOTS}</clipPath>
      </defs>
      <Night.Provider value={time === "night"}>
        <Moving.Provider value>
          {BANDS.map(([name]) => (
            <g key={name} clipPath={`url(#band-${name})`}>
              {/* (the field crops the 400-wide scene to about 340, so the sway never shows an edge) */}
              <g className={`scene-layer scene-layer--${name}`}>
                <Scene />
              </g>
            </g>
          ))}
        </Moving.Provider>
        {/* the platforms and the ground under them don't move */}
        <g clipPath="url(#band-platforms)">
          <Scene />
        </g>
      </Night.Provider>
      {time === "night" && (
        <>
          <rect className="scene-night" x="-40" width="480" height="300" />
          <NightSky region={region} />
        </>
      )}
    </svg>
  );
}
