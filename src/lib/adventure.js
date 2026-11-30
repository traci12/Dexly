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
  const stage = partnerStage(partner)
  return items.filter((item) => {
    const facts = dexStats.species[item.id]
    const inRegion =
      facts && (region.gens.includes(facts[0]) || region.extra?.includes(item.id)) && !region.exclude?.includes(item.id)
    return inRegion && !facts[3] && facts[1] <= stage && dexStats.types[item.id]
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

// Stats at a level, from base stats (simplified game formulas, no IVs/EVs/natures).
const statAt = (base, level) => Math.floor((2 * base * level) / 100) + 5
const hpAt = (base, level) => Math.floor((2 * base * level) / 100) + level + 10

function fighter(name, level, types, stats, speedMult = 1) {
  const hp = hpAt(stats[0], level)
  return {
    name,
    level,
    types,
    hp,
    maxHp: hp,
    atk: statAt(Math.max(stats[1], stats[3]), level), // its better attacking stat
    def: statAt((stats[2] + stats[4]) / 2, level),
    spe: statAt(stats[5], level) * speedMult,
  }
}

const pct = (f) => Math.max(0, Math.round((f.hp / f.maxHp) * 100))

/**
 * A battle, simulated hit by hit: HP, attack, defence and speed from base stats and levels;
 * damage from a 60-power move of the attacker's best type (same-type bonus, effectiveness,
 * random spread, 10% misses); your partner gets a small trainer bonus. Your bond (see battleMods in
 * partner.js) changes your partner's critical-hit rate and speed, and a bad mood can make it
 * skip turns. Returns { won, turns: [{ by, m, crit, skip, miss, text, hpPartner, hpWild, faint }], exp }.
 */
export function simulateBattle({ partner, partnerName, partnerTypes, partnerStats, wild, wildName, chart, mods = {}, random = Math.random }) {
  const me = fighter(partnerName, partner.level, partnerTypes, partnerStats, mods.speed ?? 1)
  const foe = fighter(`The wild ${wildName}`, wild.level, wild.types, wild.stats)
  const myMove = bestAttack(chart, me.types, foe.types)
  const foeMove = bestAttack(chart, foe.types, me.types)
  const critRate = { partner: mods.crit ?? 0.04, wild: 0.04 }

  const damage = (attacker, defender, move, crit, isPartner) => {
    if (move.m === 0) return 0
    const base = (((2 * attacker.level) / 5 + 2) * 60 * attacker.atk) / defender.def / 50 + 2
    const spread = 0.7 + random() * 0.45
    return Math.max(1, Math.floor(base * 1.5 * move.m * spread * (crit ? 1.5 : 1) * (isPartner ? 1.1 : 1)))
  }

  const partnerFirst = me.spe > foe.spe || (me.spe === foe.spe && random() < 0.5)
  const order = partnerFirst ? ['partner', 'wild'] : ['wild', 'partner']
  const turns = []
  let ended = false
  for (let round = 0; round < 12 && !ended; round++) {
    for (const by of order) {
      const attacker = by === 'partner' ? me : foe
      const defender = by === 'partner' ? foe : me
      const move = by === 'partner' ? myMove : foeMove
      if (by === 'partner' && random() < (mods.disobey ?? 0)) {
        const excuses = ['is loafing around', 'won’t obey', 'turned away', 'is ignoring orders']
        turns.push({ by, m: 1, skip: true, text: `${me.name} ${excuses[Math.floor(random() * excuses.length)]}!`, hpPartner: pct(me), hpWild: pct(foe), faint: null })
        continue
      }
      if (random() < 0.1) {
        turns.push({ by, m: 1, miss: true, text: `${attacker.name} used ${MOVES[move.type] ?? 'Tackle'}! It missed!`, hpPartner: pct(me), hpWild: pct(foe), faint: null })
        continue
      }
      const crit = move.m > 0 && random() < critRate[by]
      defender.hp = Math.max(0, defender.hp - damage(attacker, defender, move, crit, by === 'partner'))
      const moveName = MOVES[move.type] ?? 'Tackle'
      const notes = [
        crit ? 'A critical hit!' : '',
        move.m >= 2 ? 'It’s super effective!' : move.m === 0 ? 'It doesn’t affect it…' : move.m < 1 ? 'It’s not very effective…' : '',
      ].filter(Boolean)
      const faint = defender.hp === 0 ? (by === 'partner' ? 'wild' : 'partner') : null
      turns.push({ by, m: move.m, crit, text: `${attacker.name} used ${moveName}! ${notes.join(' ')}`.trim(), hpPartner: pct(me), hpWild: pct(foe), faint })
      if (faint) {
        ended = true
        break
      }
    }
  }
  // Nobody fainted in time (e.g. neither can hurt the other): whoever has more HP left wins.
  const won = foe.hp === 0 || (me.hp > 0 && pct(me) >= pct(foe))

  const bonus = wild.rarity === 'legendary' ? 3 : wild.rarity === 'pseudo' ? 2 : 1
  const exp = Math.max(1, Math.round(wild.level * 6 * (wild.total / 400) * bonus * (won ? 1 : 0.25)))
  return { won, turns, exp }
}
