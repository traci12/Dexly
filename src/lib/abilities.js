// Abilities. Each Pokémon has up to two regular abilities (slots 1 and 2) and a hidden ability
// (slot 3), from PokéAPI's pokemon_abilities table (dexStats.abilities: [slot 1, slot 2, hidden]).
// Your Pokémon keep a slot (partner.abilitySlot), so they keep "the same" ability when they
// evolve. Wild Pokémon never have their hidden ability. An Ability Capsule swaps between the two
// regular abilities; an Ability Patch swaps between a regular ability and the hidden one.

/** [slot 1, slot 2, hidden] for a Pokémon (its form's, if it has its own), or null. */
export const abilityList = (dexStats, id, form = null) =>
  (form && dexStats?.abilities?.[form]) || dexStats?.abilities?.[id] || null

/** The ability in a slot: { name, slot, hidden } (a missing slot 2 or hidden falls back to slot 1). */
export function abilityAt(list, slot) {
  if (!list) return null
  if (slot === 3 && list[2]) return { name: list[2], slot: 3, hidden: true }
  if (slot === 2 && list[1]) return { name: list[1], slot: 2, hidden: false }
  return list[0] ? { name: list[0], slot: 1, hidden: false } : null
}

/**
 * A Pokémon's ability ({ id, form, abilitySlot, ability }). `ability` is a special ability that
 * isn't one of its species' usual ones (the Mystery Gift Greninja's Battle Bond): it can't be changed.
 */
export const abilityOf = (dexStats, p) =>
  !p ? null : p.ability ? { name: p.ability, slot: 0, hidden: false, special: true } : abilityAt(abilityList(dexStats, p.id, p.form), p.abilitySlot ?? 1)

/** A wild Pokémon's ability slot: one of its regular abilities, at random (never hidden). */
export function wildAbilitySlot(list, random = Math.random) {
  return list?.[1] && random() < 0.5 ? 2 : 1
}

/** What an Ability Capsule would change this ability to (the other regular one), or null. */
export function capsuleSwap(list, current) {
  if (!list?.[1] || !current || current.hidden || current.special) return null
  return abilityAt(list, current.slot === 1 ? 2 : 1)
}

/** What an Ability Patch would change it to (regular → hidden, hidden → slot 1), or null. */
export function patchSwap(list, current) {
  if (!list?.[2] || !current || current.special) return null
  if (current.hidden) return abilityAt(list, 1)
  return list[2] === current.name ? null : abilityAt(list, 3)
}

/** An ability's display name from its PokéAPI name (battle-bond → Battle Bond). */
export const abilityName = (name) => (name ?? '').split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')
