import { nobleBlocked } from './nobles.js'
import { multiplier } from './teamAnalysis.js'
import { REGION_ADJECTIVE, regionalFormOf } from './dexStats.js'
import { formatName } from './pokeapi.js'
import { partnerStage } from './partner.js'

// PC Adventure: scan the surroundings in a region, meet a wild Pokémon, battle it for EXP.
//
// Encounter rules
// - Pokémon first found in the chosen region (its generation); Hisui has the Legends: Arceus
//   Hisui Pokédex instead (242 species from every generation).
// - Level: your partner's level, up to 2 above or below.
// - Evolution stage: the same as your partner's or lower (a basic partner meets basic Pokémon).
//   A partner that won't evolve any further — fully evolved, a Pokémon that never evolves (most
//   legendaries, Tauros…) or a special form that can't (Partner Pikachu) — meets every stage.
// - Mythical Pokémon never appear. Pseudo-legendary lines are very rare (×0.03) and legendary
//   Pokémon extremely rare (×0.003).
// - Regional forms only in their region: in Alola, Rattata is Alolan Rattata (and Alola's pool
//   gains the Pokémon that have Alolan forms); elsewhere it's the usual Rattata. Same for Galar,
//   Hisui and Paldea.
// - Day or night: some Pokémon only come out at night (Ghost and Dark types, Hoothoot, Zubat,
//   Oddish, Spinarak…) and some only by day (Ledyba, Sunkern, Caterpie, Yungoos…), by your
//   device's clock. Legendary and pseudo-legendary Pokémon come out any time.

// The Hisui Pokédex (PokéAPI pokedex 30, "hisui"), in its order: species ids
const HISUI_DEX = new Set([
  722, 723, 724, 155, 156, 157, 501, 502, 503, 399, 400, 396, 397, 398, 403, 404, 405, 265, 266, 267, 268, 269,
  77, 78, 133, 134, 135, 136, 196, 197, 470, 471, 700, 41, 42, 169, 425, 426, 401, 402, 418, 419, 412, 413,
  414, 74, 75, 76, 234, 899, 446, 143, 46, 47, 172, 25, 26, 63, 64, 65, 390, 391, 392, 427, 428, 420, 421, 54,
  55, 415, 416, 123, 900, 212, 214, 439, 122, 190, 424, 129, 130, 422, 423, 211, 904, 440, 113, 242, 406, 315,
  407, 455, 548, 549, 114, 465, 339, 340, 453, 454, 280, 281, 282, 475, 193, 469, 449, 450, 417, 434, 435, 216,
  217, 901, 704, 705, 706, 95, 208, 111, 112, 464, 438, 185, 108, 463, 175, 176, 468, 387, 388, 389, 137, 233,
  474, 92, 93, 94, 442, 198, 430, 201, 363, 364, 365, 223, 224, 451, 452, 58, 59, 431, 432, 66, 67, 68, 441,
  355, 356, 477, 393, 394, 395, 458, 226, 550, 902, 37, 38, 72, 73, 456, 457, 240, 126, 467, 81, 82, 462, 436,
  437, 239, 125, 466, 207, 472, 443, 444, 445, 299, 476, 100, 101, 479, 433, 358, 200, 429, 173, 35, 36, 215,
  903, 461, 361, 362, 478, 408, 409, 410, 411, 220, 221, 473, 712, 713, 459, 460, 570, 571, 627, 628, 447, 448,
  480, 481, 482, 485, 486, 488, 641, 642, 645, 905, 483, 484, 487, 493, 489, 490, 492, 491,
])

export const REGIONS = [
  { id: 'kanto', name: 'Kanto', gens: [1] },
  { id: 'johto', name: 'Johto', gens: [2] },
  { id: 'hoenn', name: 'Hoenn', gens: [3] },
  { id: 'sinnoh', name: 'Sinnoh', gens: [4] },
  // Ancient Sinnoh (Legends: Arceus): the Hisui Pokédex's 242 species — from every generation
  // (Rowlet, Cyndaquil, Oshawott, Zorua, Goomy…), with the ones first found in Hisui (Wyrdeer,
  // Kleavor, Ursaluna, Basculegion, Sneasler, Overqwil, Enamorus)
  { id: 'hisui', name: 'Hisui', dex: HISUI_DEX },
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

// Night owls and early birds (besides Ghost and Dark types, which only come out at night)
const NIGHT_ONLY = new Set([41, 42, 43, 44, 48, 49, 163, 164, 167, 168, 337, 402, 755, 756])
const DAY_ONLY = new Set([10, 11, 13, 14, 165, 166, 191, 192, 338, 734, 735])

/** 'night', 'day' or null: when species `id` (with these types) comes out. */
export function activeTime(id, types = [], facts = null) {
  if (facts?.[2] || PSEUDO.has(id)) return null
  if (NIGHT_ONLY.has(id) || types.includes('ghost') || types.includes('dark')) return 'night'
  if (DAY_ONLY.has(id)) return 'day'
  return null
}

/** The species that have a regional form in `regionId` (Alola, Galar, Hisui, Paldea). */
const regionalSpecies = (dexStats, regionId) =>
  new Set(Object.values(dexStats.forms ?? {}).filter(([, r]) => r === regionId).map(([species]) => species))

/**
 * The Pokémon that can appear in `region` for this partner (by the rules above), at `time`.
 * Pseudo-legendaries only once you're that region's Champion (`pseudoOpen`).
 */
export function encounterPool(regionId, partner, items, dexStats, time = null, pseudoOpen = true) {
  const region = regionById(regionId)
  const regional = regionalSpecies(dexStats, regionId)
  // (a caught partner's stage comes from the species data; starters' from partner.js)
  const mine = dexStats.species[partner.id]
  const special = partner.form && !dexStats.forms?.[partner.form] // (Partner Pikachu, caps…: can't evolve)
  const final = mine && (mine[5] === 0 || special)
  const stage = final ? 3 : (mine?.[1] ?? partnerStage(partner))
  return items.filter((item) => {
    const facts = dexStats.species[item.id]
    const inRegion =
      facts &&
      (region.dex ? region.dex.has(item.id) : region.gens.includes(facts[0]) || regional.has(item.id)) &&
      !region.exclude?.includes(item.id)
    // no legendaries, sub-legendaries (the birds, beasts, Regis, Lake guardians…) or mythicals in
    // the wild — and no Noble Pokémon (Hisui's challenge: lib/nobles.js)
    if (!inRegion || facts[2] || facts[3] || facts[1] > stage || !dexStats.types[item.id]) return false
    if (nobleBlocked(regionId, item.id)) return false
    if (!pseudoOpen && PSEUDO.has(item.id)) return false
    if (!time) return true
    const form = regional.has(item.id) ? regionalFormOf(dexStats, item.id, regionId) : null
    const when = activeTime(item.id, dexStats.types[form ?? item.id], facts)
    return !when || when === time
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
export function scanForPokemon({ region, partner, items, dexStats, chart = null, time = null, pseudoOpen = true, random = Math.random }) {
  if (random() < NOTHING_CHANCE) return null
  const pool = encounterPool(region, partner, items, dexStats, time, pseudoOpen)
  if (pool.length === 0) return null
  const weights = pool.map((item) => RARITY_WEIGHT[rarityOf(item.id, dexStats.species[item.id])])
  let roll = random() * sum(weights)
  const item = pool.find((_, i) => (roll -= weights[i]) < 0) ?? pool[pool.length - 1]
  // its regional form here, if it has one (Alolan Rattata in Alola…)
  const form = regionalFormOf(dexStats, item.id, region)
  const shape = form ?? item.id
  const types = dexStats.types[shape] ?? dexStats.types[item.id]
  const strongAgainstYou = hasTypeAdvantage(chart, types, dexStats.types[partner.form ?? partner.id])
  const offset = strongAgainstYou ? -1 - Math.floor(random() * 2) : Math.floor(random() * 5) - 2
  const level = Math.max(1, Math.min(100, partner.level + offset))
  const stats = dexStats.stats[shape] ?? dexStats.stats[item.id]
  return {
    item,
    form, // the regional form's Pokémon id (sprites, types, stats, moves), or null
    shape, // the Pokémon id to draw and use: the form, or the species
    name: form ? `${REGION_ADJECTIVE[region]} ${formatName(item.name)}` : formatName(item.name),
    activeTime: activeTime(item.id, types, dexStats.species[item.id]),
    level,
    types,
    stats,
    total: sum(stats),
    rarity: rarityOf(item.id, dexStats.species[item.id]),
    captureRate: dexStats.species[item.id]?.[4] ?? 45,
  }
}

// Battles (turn by turn, with real moves) are in lib/battle.js.
