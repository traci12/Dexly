// Terastallization. A Pokémon holding a Tera Shard can Terastallize once per battle (the
// Terastallize button): it turns crystal, wears a Tera Jewel crown, and its type becomes its
// Tera Type — moves of that type get stronger (×1.5, or ×2 when it was already its type), and it
// keeps its old types' STAB too. Tera Blast becomes its Tera Type (physical when its Attack is
// higher). The Stellar Tera Type (Stellar Tera Shard, Mystery Gift only) keeps its types but
// boosts every move: its own types' moves ×2, others ×1.2, and Stellar moves (Tera Blast, and
// Terapagos's Tera Starstorm) ×1.5. Terapagos becomes its Stellar Form.

export const TERA_TYPES = [
  'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison', 'ground',
  'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
]

import stellarShard from '../assets/items/stellar-tera-shard.webp'

const cap = (s) => s[0].toUpperCase() + s.slice(1)

export const TERAPAGOS = 1024
export const TERAPAGOS_TERASTAL = 10276
export const TERAPAGOS_STELLAR = 10277

/** The Tera Shards: the Poké Mart sells one per type; the Stellar one is a Mystery Gift. */
export const TERA_SHARDS = {
  ...Object.fromEntries(
    TERA_TYPES.map((type) => [
      `${type}-tera-shard`,
      {
        name: `${cap(type)} Tera Shard`,
        price: 6000,
        kind: 'tera',
        teraType: type,
        about: `Held: it can Terastallize into the ${cap(type)} type once per battle — its type becomes ${cap(type)} and ${cap(type)}-type moves get stronger.`,
      },
    ]),
  ),
  'stellar-tera-shard': {
    name: 'Stellar Tera Shard',
    price: 0,
    kind: 'tera',
    teraType: 'stellar',
    event: true,
    icon: stellarShard, // its own picture (PokéAPI has none)
    about:
      'Event item (Mystery Gift only). Held: it can Terastallize into the Stellar type once per battle — every move gets stronger, Stellar moves (Tera Blast, Tera Starstorm) most of all.',
  },
}

/** The type a move has for a (Terastallized) user: Tera Blast and Tera Starstorm change. */
export function teraMove(move, user) {
  if (!user?.terastal) return move
  const special = (user.stats?.['special-attack'] ?? 0) >= (user.stats?.attack ?? 0)
  if (move.id === 'tera-blast' || (move.id === 'tera-starstorm' && user.terastal === 'stellar' && user.isTerapagos)) {
    return { ...move, type: user.terastal, category: move.power ? (special ? 'special' : 'physical') : move.category }
  }
  return move
}

/**
 * How much a move's type boosts it (STAB): its own types ×1.5; Terastallized: its Tera Type ×1.5
 * (×2 if it was already its type); Stellar: its own types ×2, Stellar moves ×1.5, others ×1.2.
 */
export function stabOf(user, type) {
  if (!type) return 1
  const own = (user.origTypes ?? user.types).includes(type)
  if (user.terastal === 'stellar') return type === 'stellar' ? 1.5 : own ? 2 : 1.2
  if (user.terastal && type === user.terastal) return own ? 2 : 1.5
  return own ? 1.5 : 1
}

/** A Tera Type's name (stellar → Stellar). */
export const teraName = (type) => cap(type ?? 'normal')

/** The Tera Jewel's colours by Tera Type ([main, light]); Stellar is a rainbow. */
export const TERA_COLORS = {
  normal: ['#c9c2a8', '#fffdf2'],
  fire: ['#ff7a1a', '#ffe36b'],
  water: ['#3b8cff', '#bfe3ff'],
  electric: ['#ffd21f', '#fffbd0'],
  grass: ['#4cc94c', '#c8f5a0'],
  ice: ['#7fe0ff', '#effcff'],
  fighting: ['#d8502a', '#ffc9a8'],
  poison: ['#a548d8', '#e6b8ff'],
  ground: ['#d9a54a', '#f5dfa8'],
  flying: ['#9db8ff', '#eef3ff'],
  psychic: ['#ff5aa0', '#ffd0e6'],
  bug: ['#a8c21f', '#e8f5a0'],
  rock: ['#b59b5a', '#e8dcb0'],
  ghost: ['#7a5ac8', '#d4c4ff'],
  dragon: ['#6a4aff', '#c8bcff'],
  dark: ['#5a4a42', '#b8a89c'],
  steel: ['#a8b8c8', '#f4f8fc'],
  fairy: ['#ff9ad8', '#ffe4f4'],
  stellar: ['#7fd8ff', '#ffffff'],
}
export const STELLAR_RAINBOW = ['#ff5d8f', '#ffb13b', '#ffe14d', '#5be37a', '#4cc3ff', '#8a6bff', '#ff6be6']
