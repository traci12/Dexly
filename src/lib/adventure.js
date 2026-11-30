import { multiplier } from './teamAnalysis.js'
import { partnerStage } from './partner.js'

// PC Adventure: scan the surroundings in a region, meet a wild Pokémon, battle it for EXP.
//
// Encounter rules
// - Pokémon first found in the chosen region (its generation).
// - Level: your partner's level, up to 2 above or below.
// - Evolution stage: the same as your partner's or lower (a basic partner meets basic Pokémon).
// - Mythical Pokémon never appear. Pseudo-legendary lines are very rare (×0.03) and legendary
//   Pokémon extremely rare (×0.003).

export const REGIONS = [
  { gen: 1, name: 'Kanto' },
  { gen: 2, name: 'Johto' },
  { gen: 3, name: 'Hoenn' },
  { gen: 4, name: 'Sinnoh' },
  { gen: 5, name: 'Unova' },
  { gen: 6, name: 'Kalos' },
  { gen: 7, name: 'Alola' },
  { gen: 8, name: 'Galar' },
  { gen: 9, name: 'Paldea' },
]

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
export function encounterPool(region, partner, items, dexStats) {
  const stage = partnerStage(partner)
  return items.filter((item) => {
    const facts = dexStats.species[item.id]
    return facts && facts[0] === region && !facts[3] && facts[1] <= stage && dexStats.types[item.id]
  })
}

const sum = (list) => list.reduce((a, b) => a + b, 0)

/** Scan: a wild Pokémon nearby ({ item, level, types, stats, total, rarity }) or null. */
export function scanForPokemon({ region, partner, items, dexStats, random = Math.random }) {
  if (random() < NOTHING_CHANCE) return null
  const pool = encounterPool(region, partner, items, dexStats)
  if (pool.length === 0) return null
  const weights = pool.map((item) => RARITY_WEIGHT[rarityOf(item.id, dexStats.species[item.id])])
  let roll = random() * sum(weights)
  const item = pool.find((_, i) => (roll -= weights[i]) < 0) ?? pool[pool.length - 1]
  const level = Math.max(1, Math.min(100, partner.level + Math.floor(random() * 5) - 2))
  const stats = dexStats.stats[item.id]
  return {
    item,
    level,
    types: dexStats.types[item.id],
    stats,
    total: sum(stats),
    rarity: rarityOf(item.id, dexStats.species[item.id]),
  }
}

// A typical move for each type, for the battle narration.
const MOVES = {
  normal: 'Tackle', fire: 'Ember', water: 'Water Gun', electric: 'Thunder Shock', grass: 'Vine Whip',
  ice: 'Ice Shard', fighting: 'Karate Chop', poison: 'Poison Sting', ground: 'Mud-Slap',
  flying: 'Gust', psychic: 'Confusion', bug: 'Bug Bite', rock: 'Rock Throw', ghost: 'Lick',
  dragon: 'Dragon Breath', dark: 'Bite', steel: 'Metal Claw', fairy: 'Fairy Wind',
}

// The attacker's best type against the defender, and how effective it is.
function bestAttack(chart, attackTypes, defendTypes) {
  let best = null
  for (const type of attackTypes) {
    const m = chart ? multiplier(chart, type, defendTypes) : 1
    if (!best || m > best.m) best = { type, m }
  }
  return best ?? { type: 'normal', m: 1 }
}

// Type advantage → power factor (×2 ≈ 1.43, ×4 ≈ 1.86, ×½ ≈ 0.7, immune 0.4).
const edge = (m) => (m === 0 ? 0.4 : Math.min(1.9, Math.max(0.5, 1 + 0.43 * Math.log2(m))))

/**
 * A short battle. Chance to win comes from levels, base stat totals, type matchups, a small
 * trainer bonus and your bond (+2% per heart). Returns { won, chance, turns: [{ by, text, hpPartner, hpWild }], exp }.
 */
export function simulateBattle({ partner, partnerName, partnerTypes, partnerStats, wild, wildName, chart, hearts = 0, random = Math.random }) {
  const pAtk = bestAttack(chart, partnerTypes, wild.types)
  const wAtk = bestAttack(chart, wild.types, partnerTypes)
  // ×1.2 trainer bonus: a partner fighting alongside you does a bit better (as in the games)
  const pPower = (sum(partnerStats) / 100 + 4) * partner.level * edge(pAtk.m) * 1.2
  const wPower = (wild.total / 100 + 4) * wild.level * edge(wAtk.m)
  const chance = Math.max(0.08, Math.min(0.95, pPower / (pPower + wPower) + hearts * 0.02))
  const won = random() < chance

  // Turns: the faster one moves first; the loser's HP runs out on the last hit.
  const partnerFirst = (partnerStats[5] ?? 0) >= (wild.stats[5] ?? 0)
  const hitsOnLoser = 2 + Math.floor(random() * 2) // 2–3
  const winnerLeft = Math.round(15 + 60 * Math.abs(chance - 0.5) * 2 * random() + 10)
  const hp = { partner: 100, wild: 100 }
  const turns = []
  const say = (by, m) => {
    const name = by === 'partner' ? partnerName : `The wild ${wildName}`
    const move = MOVES[(by === 'partner' ? pAtk : wAtk).type] ?? 'Tackle'
    const note = m >= 2 ? ' It’s super effective!' : m === 0 ? ' It barely did anything…' : m < 1 ? ' It’s not very effective…' : ''
    return `${name} used ${move}!${note}`
  }
  const loser = won ? 'wild' : 'partner'
  const winner = won ? 'partner' : 'wild'
  const hitsOnWinner = Math.max(1, hitsOnLoser - (partnerFirst === won ? 1 : 0))
  let loserHits = 0
  let winnerHits = 0
  let attacker = partnerFirst ? 'partner' : 'wild'
  while (hp[loser] > 0) {
    const target = attacker === 'partner' ? 'wild' : 'partner'
    if (target === loser) {
      loserHits += 1
      hp[loser] = loserHits >= hitsOnLoser ? 0 : Math.max(5, Math.round(100 - (100 / hitsOnLoser) * loserHits - random() * 8))
    } else if (winnerHits < hitsOnWinner) {
      winnerHits += 1
      hp[winner] = Math.round(100 - ((100 - winnerLeft) / hitsOnWinner) * winnerHits)
    }
    turns.push({
      by: attacker,
      text: say(attacker, attacker === 'partner' ? pAtk.m : wAtk.m),
      hpPartner: hp.partner,
      hpWild: hp.wild,
    })
    attacker = target
  }

  const bonus = wild.rarity === 'legendary' ? 3 : wild.rarity === 'pseudo' ? 2 : 1
  const base = wild.level * 6 * (wild.total / 400) * bonus
  const exp = Math.max(1, Math.round(won ? base : base * 0.25))
  return { won, chance, turns, exp }
}
