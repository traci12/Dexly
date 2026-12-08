import { HOLDABLE_KINDS, ITEMS } from './bag.js'
import { savedDexStats } from './dexStats.js'
import { gmaxOf } from './gmax.js'
import { heldIds, heldLimit, isExperimentchu, megaFits } from './held.js'
import { masteryFits } from './mastery.js'
import { partnerName } from './partner.js'
import { TERAPAGOS } from './tera.js'

// Giving your partner an item to hold — the PC Box card's held slots and the Bag (#/bag/hold).

/** What an item would do held by `partner` ("Can Mega Evolve!", "Not for Pikachu"…) — here and in the Bag. */
export function heldNote(id, partner) {
  const item = ITEMS[id]
  if (!item || !partner) return ''
  const name = partnerName(partner)
  const special = isExperimentchu(partner)
  if (item.kind === 'plate')
    return partner.id === 493
      ? `Arceus becomes ${item.plateType[0].toUpperCase()}${item.plateType.slice(1)} type in battle!`
      : 'Only Arceus can use a Plate'
  if (item.kind === 'mega') return megaFits(item, partner) ? 'Can Mega Evolve!' : `Not for ${name}`
  if (item.kind === 'tera' && partner.id === TERAPAGOS && item.teraType !== 'stellar')
    return 'Terapagos can only Terastallize with the Stellar Tera Shard'
  if (item.kind === 'tera')
    return `Can Terastallize into the ${item.teraType[0].toUpperCase()}${item.teraType.slice(1)} type!`
  if (item.effect === 'seed-of-mastery')
    return special || masteryFits(savedDexStats(), partner)
      ? 'Can use Strong Style and Agile Style!'
      : 'Only for Hisuian Pokémon'
  if (item.effect === 'max-soup')
    return gmaxOf(partner)
      ? 'Can Gigantamax! (once per battle, for 3 moves)'
      : special
        ? 'Can Dynamax! (once per battle, for 3 moves)'
        : `${name} has no Gigantamax form`
  const about = (item.about ?? '').replace(/^Held: /, '')
  return about ? about[0].toUpperCase() + about.slice(1) : ''
}

/** Whether your partner could be given `id` from the Bag now (holdable, not held yet, one Plate at a time). */
export function canHold(id, partner) {
  const item = ITEMS[id]
  if (!item || !partner || !HOLDABLE_KINDS.has(item.kind)) return false
  const held = heldIds(partner)
  if (held.includes(id) || held.length >= heldLimit(partner)) return false
  return !(item.kind === 'plate' && held.some((h) => ITEMS[h]?.kind === 'plate'))
}
