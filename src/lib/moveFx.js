// How a move looks and sounds in battle. Every move gets an animation, worked out from what it
// is: its name (punches, kicks, slashes, bites, beams, balls, sound waves, quakes…), its type
// (fire flames, water jets, lightning, leaves, ice shards…) and its category (status moves glow
// on the user, or sap the target). Used by components/MoveEffect.jsx (the picture) and sfxMove
// in sfx.js (the sound).
//
// style = {
//   travel: 'lunge' | 'orb' | 'beam' | 'stream' | 'bolt' | 'rain' | 'rise' | 'rings' | 'self' | 'drain',
//   impact: 'burst' | 'fist' | 'foot' | 'slash' | 'bite' | 'multi' | 'quake' | 'sparkle' | 'up' | 'down' | 'heal' | 'none',
//   bit: the particles' shape ('ball' | 'flame' | 'drop' | 'leaf' | 'shard' | 'spark' | 'wind' | 'note' | 'star'),
//   colors: [main, light, dark], type, hits, strike (ms until it lands), length (ms in all)
// }

export const TYPE_COLORS = {
  normal: ['#c9c2a8', '#fffdf2', '#8a8370'],
  fire: ['#ff7a1a', '#ffe36b', '#c22a00'],
  water: ['#3b8cff', '#bfe3ff', '#1747a8'],
  electric: ['#ffd21f', '#fffbd0', '#c79a00'],
  grass: ['#4cc94c', '#c8f5a0', '#1e7a2a'],
  ice: ['#7fe0ff', '#effcff', '#3a9fc8'],
  fighting: ['#d8502a', '#ffc9a8', '#8a2410'],
  poison: ['#a548d8', '#e6b8ff', '#5e1f85'],
  ground: ['#d9a54a', '#f5dfa8', '#8a5f1a'],
  flying: ['#9db8ff', '#eef3ff', '#5a74c8'],
  psychic: ['#ff5aa0', '#ffd0e6', '#b01f62'],
  bug: ['#a8c21f', '#e8f5a0', '#5e7010'],
  rock: ['#b59b5a', '#e8dcb0', '#6e5a2a'],
  ghost: ['#7a5ac8', '#d4c4ff', '#3a2470'],
  dragon: ['#6a4aff', '#c8bcff', '#2e1aa8'],
  dark: ['#5a4a42', '#b8a89c', '#1e1612'],
  steel: ['#a8b8c8', '#f4f8fc', '#5a6878'],
  fairy: ['#ff9ad8', '#ffe4f4', '#c8448e'],
  stellar: ['#7fd8ff', '#ffffff', '#8a6bff'],
}

// how each type's particles look when they stream or burst
const TYPE_BIT = {
  normal: 'star',
  fire: 'flame',
  water: 'drop',
  electric: 'spark',
  grass: 'leaf',
  ice: 'shard',
  fighting: 'star',
  poison: 'ball',
  ground: 'ball',
  flying: 'wind',
  psychic: 'ball',
  bug: 'ball',
  rock: 'shard',
  ghost: 'ball',
  dragon: 'flame',
  dark: 'ball',
  steel: 'shard',
  fairy: 'star',
  stellar: 'star',
}

// a special move's usual delivery, by type (when its name doesn't say)
const TYPE_TRAVEL = {
  normal: 'rings',
  fire: 'stream',
  water: 'stream',
  electric: 'bolt',
  grass: 'stream',
  ice: 'stream',
  fighting: 'orb',
  poison: 'orb',
  ground: 'rise',
  flying: 'stream',
  psychic: 'rings',
  bug: 'stream',
  rock: 'rain',
  ghost: 'orb',
  dragon: 'stream',
  dark: 'rings',
  steel: 'beam',
  fairy: 'stream',
  stellar: 'beam',
}

// when each delivery lands (ms after the move starts)
const STRIKE = { lunge: 380, orb: 560, beam: 480, stream: 600, bolt: 320, rain: 620, rise: 480, rings: 520, self: 520, drain: 460 }

const words = (id, list) => list.some((w) => id === w || id.startsWith(`${w}-`) || id.endsWith(`-${w}`) || id.includes(`-${w}-`))
const part = (id, list) => list.some((w) => id.includes(w))

const HEALS = ['recover', 'roost', 'rest', 'synthesis', 'moonlight', 'morning-sun', 'wish', 'milk-drink', 'soft-boiled', 'slack-off', 'heal-order', 'shore-up', 'aqua-ring', 'ingrain', 'life-dew', 'jungle-healing']
const SOUND = ['growl', 'roar', 'screech', 'sing', 'supersonic', 'snarl', 'uproar', 'echoed-voice', 'hyper-voice', 'bug-buzz', 'boomburst', 'disarming-voice', 'chatter', 'round', 'relic-song', 'perish-song', 'noble-roar', 'parting-shot', 'metal-sound', 'grass-whistle', 'overdrive', 'sparkling-aria', 'clanging-scales', 'torch-song', 'alluring-voice', 'psychic-noise']

/** The animation for a move (anim = { id, type, category, self, heal, drain, hits } from a battle event). */
export function moveStyle(anim) {
  const id = anim.id ?? ''
  const type = TYPE_COLORS[anim.type] ? anim.type : 'normal'
  const colors = TYPE_COLORS[type]
  let bit = TYPE_BIT[type]
  let travel
  let impact = 'burst'
  const hits = Math.max(1, anim.hits ?? 1)

  if (anim.category === 'status' || anim.status) {
    if (anim.heal || HEALS.includes(id)) [travel, impact] = ['self', 'heal']
    else if (anim.self) [travel, impact] = ['self', 'up']
    else if (SOUND.includes(id) || part(id, ['voice', 'song', 'sound'])) [travel, impact, bit] = ['rings', 'down', 'note']
    else if (part(id, ['powder', 'spore', 'smoke', 'gas', 'sand-attack', 'cotton', 'string-shot', 'spider-web', 'mist'])) [travel, impact] = ['stream', 'down']
    else [travel, impact] = ['rings', 'down']
  } else if (anim.drain || part(id, ['drain', 'absorb', 'leech'])) {
    ;[travel, impact] = ['drain', 'burst']
  } else if (words(id, ['earthquake', 'magnitude', 'bulldoze', 'fissure', 'stomping-tantrum', 'earth-power', 'high-horsepower', 'precipice-blades', 'tectonic'])) {
    ;[travel, impact] = ['rise', 'quake']
  } else if (SOUND.includes(id) || part(id, ['voice', 'song', 'pulse', 'wave', 'boom', 'buzz', 'roar'])) {
    ;[travel, impact] = ['rings', 'burst']
    if (SOUND.includes(id) || part(id, ['voice', 'song', 'buzz', 'roar'])) bit = 'note'
  } else if (anim.category === 'physical') {
    if (part(id, ['punch', 'fist', 'hammer-arm', 'mach-punch', 'uppercut', 'cross-chop', 'karate-chop', 'brick-break', 'force-palm', 'arm-thrust', 'jab'])) impact = 'fist'
    else if (part(id, ['kick', 'stomp', 'axe-kick', 'triple-axel'])) impact = 'foot'
    else if (part(id, ['slash', 'claw', 'cut', 'scratch', 'scissor', 'blade', 'sword', 'razor', 'cutter', 'slice', 'swipe', 'fury-swipes', 'kowtow', 'aqua-cutter', 'night-slash']))
      impact = 'slash'
    else if (part(id, ['bite', 'fang', 'crunch', 'jaw', 'chomp'])) impact = 'bite'
    else if (hits > 1 || part(id, ['fury-attack', 'double', 'barrage', 'triple'])) impact = 'multi'
    travel = 'lunge'
    if (words(id, ['rock-slide', 'avalanche', 'icicle-crash', 'rock-tomb', 'stone-axe'])) [travel, bit] = ['rain', 'shard']
    if (part(id, ['stone-edge', 'spike', 'stalagmite', 'ice-spinner'])) [travel, bit] = ['rise', 'shard']
    if (part(id, ['pin-missile', 'bullet', 'seed', 'icicle-spear', 'rock-blast', 'shot', 'bomb', 'ball', 'throw', 'barrage', 'spike-cannon']) && !part(id, ['ball-roll'])) travel = 'orb'
  } else {
    // special
    travel = TYPE_TRAVEL[type]
    if (part(id, ['beam', 'ray', 'laser', 'cannon', 'gleam', 'prismatic', 'eternabeam', 'flash-cannon'])) travel = 'beam'
    else if (part(id, ['ball', 'bomb', 'sphere', 'orb', 'shot', 'bullet', 'focus-blast', 'sludge', 'mist-ball', 'luster-purge', 'energy', 'weather-ball', 'electro-ball', 'moonblast', 'aura-sphere']))
      travel = 'orb'
    else if (words(id, ['thunder', 'blizzard', 'hurricane', 'draco-meteor', 'meteor-beam', 'fleur-cannon', 'hail', 'bleakwind-storm', 'wildbolt-storm', 'sandsear-storm', 'springtide-storm']) || part(id, ['storm']))
      travel = 'rain'
    else if (part(id, ['thunder', 'shock', 'spark', 'volt', 'zap', 'discharge', 'charge'])) travel = 'bolt'
    else if (part(id, ['eruption', 'magma', 'geyser', 'earth', 'mud', 'power-gem', 'ancient-power'])) travel = 'rise'
    else if (part(id, ['flamethrower', 'ember', 'fire', 'flame', 'burn', 'heat', 'inferno', 'water', 'hydro', 'surf', 'bubble', 'scald', 'gust', 'wind', 'twister', 'leaf', 'petal', 'razor-leaf', 'powder', 'breath', 'spit', 'icy-wind', 'snow']))
      travel = 'stream'
    if (part(id, ['bubble'])) bit = 'drop'
    if (part(id, ['petal', 'leaf', 'magical-leaf'])) bit = 'leaf'
    if (part(id, ['power-gem', 'ancient-power'])) bit = 'shard'
    if (type === 'fairy' || part(id, ['dazzling', 'moonblast', 'gleam'])) impact = 'sparkle'
  }
  const strike = STRIKE[travel] ?? 500
  return { travel, impact, bit, colors, type, hits, strike, length: strike + (impact === 'multi' ? 160 * Math.min(5, hits) : 0) + 480 }
}
