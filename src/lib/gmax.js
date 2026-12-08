// Gigantamax. A Pokémon that has a Gigantamax form and holds Max Soup Gigantamaxes by itself at
// the start of a battle: it becomes huge (its Gigantamax form's sprite), its HP doubles, and its
// moves become Max Moves — the move of its own G-Max type becomes its G-Max Move (Charizard's
// Fire moves become G-Max Wildfire), status moves become Max Guard. It lasts for 3 of its moves,
// then it goes back to normal (HP halves back), and always after the battle.

export const GMAX_TURNS = 3

// [species id, its form (or null), Gigantamax form id, G-Max Move, the move's type, its animation]
// (Gigantamax form ids from PokéAPI's pokemon table)
const LIST = [
  [3, null, 10195, 'G-Max Vine Lash', 'grass', 'vinelash'],
  [6, null, 10196, 'G-Max Wildfire', 'fire', 'wildfire'],
  [9, null, 10197, 'G-Max Cannonade', 'water', 'cannonade'],
  [12, null, 10198, 'G-Max Befuddle', 'bug', 'befuddle'],
  [25, null, 10199, 'G-Max Volt Crash', 'electric', 'voltcrash'],
  [52, null, 10200, 'G-Max Gold Rush', 'normal', 'goldrush'],
  [68, null, 10201, 'G-Max Chi Strike', 'fighting', 'chistrike'],
  [94, null, 10202, 'G-Max Terror', 'ghost', 'terror'],
  [99, null, 10203, 'G-Max Foam Burst', 'water', 'foamburst'],
  [131, null, 10204, 'G-Max Resonance', 'ice', 'resonance'],
  [133, null, 10205, 'G-Max Cuddle', 'normal', 'cuddle'],
  [143, null, 10206, 'G-Max Replenish', 'normal', 'replenish'],
  [569, null, 10207, 'G-Max Malodor', 'poison', 'malodor'],
  [809, null, 10208, 'G-Max Meltdown', 'steel', 'meltdown'],
  [812, null, 10209, 'G-Max Drum Solo', 'grass', 'drumsolo'],
  [815, null, 10210, 'G-Max Fireball', 'fire', 'fireball'],
  [818, null, 10211, 'G-Max Hydrosnipe', 'water', 'hydrosnipe'],
  [823, null, 10212, 'G-Max Wind Rage', 'flying', 'windrage'],
  [826, null, 10213, 'G-Max Gravitas', 'psychic', 'gravitas'],
  [834, null, 10214, 'G-Max Stonesurge', 'water', 'stonesurge'],
  [839, null, 10215, 'G-Max Volcalith', 'rock', 'volcalith'],
  [841, null, 10216, 'G-Max Tartness', 'grass', 'tartness'],
  [842, null, 10217, 'G-Max Sweetness', 'grass', 'sweetness'],
  [844, null, 10218, 'G-Max Sandblast', 'ground', 'sandblast'],
  [849, null, 10219, 'G-Max Stun Shock', 'electric', 'stunshock'],
  [849, 10184, 10228, 'G-Max Stun Shock', 'electric', 'stunshock'],
  [851, null, 10220, 'G-Max Centiferno', 'fire', 'centiferno'],
  [858, null, 10221, 'G-Max Smite', 'fairy', 'smite'],
  [861, null, 10222, 'G-Max Snooze', 'dark', 'snooze'],
  [869, null, 10223, 'G-Max Finale', 'fairy', 'finale'],
  [879, null, 10224, 'G-Max Steelsurge', 'steel', 'steelsurge'],
  [884, null, 10225, 'G-Max Depletion', 'dragon', 'depletion'],
  [892, null, 10226, 'G-Max One Blow', 'dark', 'oneblow'],
  [892, 10191, 10227, 'G-Max Rapid Flow', 'water', 'rapidflow'],
  // (Eternatus — from Galar's Max Raid Den: with Max Soup it becomes Eternamax)
  [890, null, 10190, 'G-Max Eternabeam', 'dragon', 'depletion'],
]

/** The Gigantamax form ids (for their types, stats and sprites). */
export const GMAX_FORM_IDS = new Set(LIST.map((g) => g[2]))

/** A Pokémon's Gigantamax ({ id, form }): { id (form id), move, type, fx } or null. */
export function gmaxOf(p) {
  const hit = p && LIST.find(([species, form]) => species === p.id && (form ?? null) === (p.form ?? null))
  return hit ? { id: hit[2], move: hit[3], type: hit[4], fx: hit[5] } : null
}

// Max Moves, by type (and what they also do: a stat change to the user, or to the target)
export const MAX_MOVES = {
  normal: ['Max Strike', { target: { speed: -1 } }],
  fire: ['Max Flare', {}],
  water: ['Max Geyser', {}],
  grass: ['Max Overgrowth', {}],
  electric: ['Max Lightning', {}],
  ice: ['Max Hailstorm', {}],
  fighting: ['Max Knuckle', { user: { attack: 1 } }],
  poison: ['Max Ooze', { user: { 'special-attack': 1 } }],
  ground: ['Max Quake', { user: { 'special-defense': 1 } }],
  flying: ['Max Airstream', { user: { speed: 1 } }],
  psychic: ['Max Mindstorm', {}],
  bug: ['Max Flutterby', { target: { 'special-attack': -1 } }],
  rock: ['Max Rockfall', {}],
  ghost: ['Max Phantasm', { target: { defense: -1 } }],
  dragon: ['Max Wyrmwind', { target: { attack: -1 } }],
  dark: ['Max Darkness', { target: { 'special-defense': -1 } }],
  steel: ['Max Steelspike', { user: { defense: 1 } }],
  fairy: ['Max Starfall', {}],
}

// a few G-Max Moves have a fixed power (the Galar starters') or their own extra effect
const GMAX_POWER = { 'G-Max Drum Solo': 160, 'G-Max Fireball': 160, 'G-Max Hydrosnipe': 160 }
// what each G-Max Move does besides its damage
export const GMAX_EFFECTS = {
  'G-Max Wildfire': { burn: true }, // the foe keeps burning for a few turns
  'G-Max Vine Lash': { burn: true },
  'G-Max Cannonade': { burn: true },
  'G-Max Volcalith': { burn: true },
  'G-Max Centiferno': { burn: true },
  'G-Max Sandblast': { burn: true },
  'G-Max Gold Rush': { money: true }, // extra prize money
  'G-Max Finale': { heal: 6 }, // heals the user 1/6 of its HP
  'G-Max Sweetness': { heal: 6 },
  'G-Max Replenish': { heal: 8 },
  'G-Max Chi Strike': { crit: true }, // critical hits more likely
  'G-Max Tartness': { target: { evasion: -1 } },
  'G-Max Befuddle': { target: { speed: -1 } },
  'G-Max Stun Shock': { target: { speed: -1 } },
  // Experimentchu's own Electric Max Move: Alolan Raichu surfing on its tail through a storm
  'Max Sparksurf': { target: { speed: -1 } },
  'G-Max Malodor': { target: { attack: -1 } },
  'G-Max Terror': { target: { evasion: -1 } },
  'G-Max Snooze': { target: { speed: -2 } },
  'G-Max Cuddle': { target: { attack: -1 } },
  'G-Max Smite': { target: { accuracy: -1 } },
  'G-Max Gravitas': { target: { evasion: -2 } },
  'G-Max Resonance': { user: { defense: 1, 'special-defense': 1 } },
  'G-Max Meltdown': { target: { defense: -1 } },
  'G-Max Steelsurge': { burn: true },
  'G-Max Stonesurge': { burn: true },
  'G-Max Foam Burst': { target: { speed: -2 } },
  'G-Max Wind Rage': { target: { evasion: -1 } },
  'G-Max Depletion': { target: { 'special-attack': -1 } },
  'G-Max Drum Solo': {},
  'G-Max Fireball': {},
  'G-Max Hydrosnipe': {},
  'G-Max One Blow': {},
  'G-Max Rapid Flow': {},
}

/** A Max Move's power from the move's (the games' table; Fighting and Poison are weaker). */
export function maxPower(power, type) {
  const weak = type === 'fighting' || type === 'poison'
  const steps = weak ? [70, 75, 80, 85, 90, 95, 100] : [90, 100, 110, 120, 130, 140, 150]
  if (!power || power <= 40) return steps[0]
  if (power <= 50) return steps[1]
  if (power <= 60) return steps[2]
  if (power <= 70) return steps[3]
  if (power <= 100) return steps[4]
  if (power <= 140) return steps[5]
  return steps[6]
}

const toChanges = (o) => Object.entries(o ?? {}).map(([stat, change]) => ({ stat, change }))

/**
 * The Max Move a move becomes while Gigantamaxed (`gmax` from gmaxOf): its G-Max Move (for a move
 * of the G-Max Move's type), a Max Move, or Max Guard (status moves). Never misses.
 */
export function maxMoveOf(move, gmax) {
  if (move.category === 'status' || !move.power) {
    return { ...move, id: 'max-guard', name: 'Max Guard', type: 'normal', category: 'status', power: 0, accuracy: null, priority: 4, statChanges: [], healing: 0, maxMove: true, maxGuard: true, target: 'user' }
  }
  const gmaxMove = gmax && move.type === gmax.type
  const [maxName, extra] = MAX_MOVES[move.type] ?? MAX_MOVES.normal
  const name = gmaxMove ? gmax.move : maxName
  const effect = gmaxMove ? (GMAX_EFFECTS[name] ?? {}) : extra
  return {
    ...move,
    id: gmaxMove ? `gmax-${gmax.fx}` : `max-${move.type}`,
    name,
    power: (gmaxMove && GMAX_POWER[name]) || maxPower(move.power, move.type),
    accuracy: null,
    priority: 0,
    statChanges: [],
    drain: 0,
    minHits: null,
    maxHits: null,
    maxMove: true,
    gmaxFx: gmaxMove ? gmax.fx : null,
    maxEffect: { user: toChanges(effect.user), target: toChanges(effect.target), burn: Boolean(effect.burn), heal: effect.heal ?? 0, money: Boolean(effect.money), crit: Boolean(effect.crit) },
  }
}
