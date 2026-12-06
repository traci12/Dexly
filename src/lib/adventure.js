import { multiplier } from './teamAnalysis.js'
import { partnerStage } from './partner.js'

// PC Adventure: scan the surroundings in a region, meet a wild Pokémon, battle it for EXP.
//
// Encounter rules
// - Pokémon first found in the chosen region (its generation; Hisui adds its own species).
// - Level: your partner's level, up to 2 above or below.
// - Evolution stage: the same as your partner's or lower (a basic partner meets basic Pokémon).
// - Mythical Pokémon never appear. Pseudo-legendary lines are very rare (×0.03) and legendary
//   Pokémon extremely rare (×0.003).

export const REGIONS = [
  { id: 'kanto', name: 'Kanto', gens: [1] },
  { id: 'johto', name: 'Johto', gens: [2] },
  { id: 'hoenn', name: 'Hoenn', gens: [3] },
  { id: 'sinnoh', name: 'Sinnoh', gens: [4] },
  // Ancient Sinnoh (Legends: Arceus): Sinnoh's Pokémon plus the ones first found in Hisui
  // (Wyrdeer, Kleavor, Ursaluna, Basculegion, Sneasler, Overqwil, Enamorus).
  { id: 'hisui', name: 'Hisui', gens: [4], extra: [899, 900, 901, 902, 903, 904, 905] },
  { id: 'unova', name: 'Unova', gens: [5] },
  { id: 'kalos', name: 'Kalos', gens: [6] },
  { id: 'alola', name: 'Alola', gens: [7] },
  // (the Hisui species are generation 8 in PokéAPI, but they belong to Hisui)
  { id: 'galar', name: 'Galar', gens: [8], exclude: [899, 900, 901, 902, 903, 904, 905] },
  { id: 'paldea', name: 'Paldea', gens: [9] },
]

export const regionById = (id) => REGIONS.find((r) => r.id === id) ?? REGIONS[0]

// The ten pseudo-legendary families (all stages): Dratini, Larvitar, Bagon, Beldum, Gible,
// Deino, Goomy, Jangmo-o, Dreepy, Frigibax lines.
const PSEUDO = new Set([
  147, 148, 149, 246, 247, 248, 371, 372, 373, 374, 375, 376, 443, 444, 445, 633, 634, 635, 704, 705,
  706, 782, 783, 784, 885, 886, 887, 996, 997, 998,
])
export const RARITY_WEIGHT = { normal: 1, pseudo: 0.03, legendary: 0.003 }
export const NOTHING_CHANCE = 0.1

export function rarityOf(id, facts) {
  if (facts?.[2]) return 'legendary'
  if (PSEUDO.has(id)) return 'pseudo'
  return 'normal'
}

/** The Pokémon that can appear in `region` for this partner (by the rules above). */
export function encounterPool(regionId, partner, items, dexStats) {
  const region = regionById(regionId)
  // (a caught partner's stage comes from the species data; starters' from partner.js)
  const stage = dexStats.species[partner.id]?.[1] ?? partnerStage(partner)
  return items.filter((item) => {
    const facts = dexStats.species[item.id]
    const inRegion =
      facts && (region.gens.includes(facts[0]) || region.extra?.includes(item.id)) && !region.exclude?.includes(item.id)
    return inRegion && !facts[3] && facts[1] <= stage && dexStats.types[item.id]
  })
}

const sum = (list) => list.reduce((a, b) => a + b, 0)

/** Scan: a wild Pokémon nearby ({ item, level, types, stats, total, rarity }) or null. */
// Does a Pokémon of `attackerTypes` hit `defenderTypes` super effectively with its own types?
function hasTypeAdvantage(chart, attackerTypes = [], defenderTypes = []) {
  return Boolean(chart) && attackerTypes.some((type) => multiplier(chart, type, defenderTypes) >= 2)
}

/**
 * Scan for a wild Pokémon: one from the region's pool (rare ones rarely), at your partner's
 * level ±2 — but always 1–2 levels lower when its type is strong against your partner's (so a
 * bad matchup is still a fair fight). `chart` is the type chart (teamAnalysis.js).
 */
export function scanForPokemon({ region, partner, items, dexStats, chart = null, random = Math.random }) {
  if (random() < NOTHING_CHANCE) return null
  const pool = encounterPool(region, partner, items, dexStats)
  if (pool.length === 0) return null
  const weights = pool.map((item) => RARITY_WEIGHT[rarityOf(item.id, dexStats.species[item.id])])
  let roll = random() * sum(weights)
  const item = pool.find((_, i) => (roll -= weights[i]) < 0) ?? pool[pool.length - 1]
  const types = dexStats.types[item.id]
  const strongAgainstYou = hasTypeAdvantage(chart, types, dexStats.types[partner.id])
  const offset = strongAgainstYou ? -1 - Math.floor(random() * 2) : Math.floor(random() * 5) - 2
  const level = Math.max(1, Math.min(100, partner.level + offset))
  const stats = dexStats.stats[item.id]
  return {
    item,
    level,
    types,
    stats,
    total: sum(stats),
    rarity: rarityOf(item.id, dexStats.species[item.id]),
    captureRate: dexStats.species[item.id]?.[4] ?? 45,
  }
}

// Battles (turn by turn, with real moves) are in lib/battle.js.
