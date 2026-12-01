import { formatName } from './pokeapi.js'

// When a Pokémon evolves in Dexly (data from PokéAPI's evolution tables, see dexStats.js):
// - by level (Charmander → Charmeleon at 16, Magikarp → Gyarados at 20): at that level;
// - by friendship (Pichu → Pikachu, Eevee → Espeon…): on a level-up with a strong bond
//   (4 hearts or more);
// - anything else (a stone, a trade, special conditions — Pikachu → Raichu, Kadabra →
//   Alakazam…): there are no stones or trades here, so it evolves at Lv. 30 instead.
// Where there's a choice (Eevee, Wurmple, Tyrogue…), it's a surprise: one is picked at random.

export const OTHER_EVOLUTION_LEVEL = 30
export const FRIENDSHIP_AFFECTION = 80

const pickOne = (list, random) => list[Math.floor(random() * list.length)]

/** What species `id` evolves into now (at `level`, with `affection`), or null: { to, name }. */
export function nextEvolution(dexStats, id, level, affection = 0, random = Math.random) {
  const options = dexStats?.evolutions?.[id]
  if (!options?.length) return null
  const byLevel = options.filter((o) => o[3] === 'level')
  let choice = null
  if (byLevel.length) {
    const lowest = Math.min(...byLevel.map((o) => o[2]))
    if (level >= lowest) choice = pickOne(byLevel.filter((o) => o[2] === lowest), random)
  } else {
    const friendship = options.filter((o) => o[3] === 'friendship')
    const other = options.filter((o) => o[3] === 'other')
    if (friendship.length && affection >= FRIENDSHIP_AFFECTION) choice = pickOne(friendship, random)
    else if (other.length && level >= OTHER_EVOLUTION_LEVEL) choice = pickOne(other, random)
  }
  return choice ? { to: choice[0], name: formatName(choice[1]) } : null
}
