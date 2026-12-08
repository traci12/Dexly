import { formatName } from './pokeapi.js'

// Roaming legendaries: once you've caught a trial's legendary (lib/trials.js), its guardians roam
// free — Lugia's birds (Articuno, Zapdos, Moltres) across Kanto, Ho-Oh's beasts (Raikou, Entei,
// Suicune) across Johto. Now and then the DexNav picks one up. Like a Noble, no ball works on it
// until you beat it; then any ball catches it, 100%. Once caught, it stops roaming. Progress lives
// with the Nobles' (lib/nobles.js): { 'roam-144': 'calmed' | 'caught' }.

export const ROAMERS = {
  kanto: { after: 'lugia', species: [144, 145, 146] },
  johto: { after: 'hooh', species: [243, 244, 245] },
}
export const ROAM_CHANCE = 0.08 // (a scan finds a roamer this often, while any are still out there)
export const ROAM_HP = 1.5 // (a roamer's HP, times its usual)

export const roamKey = (id) => `roam-${id}`
export const isRoamKey = (key) => typeof key === 'string' && key.startsWith('roam-')

/** The legendaries roaming `region` now (species ids): its trial's legendary is caught, they aren't. */
export function roamersIn(region, nobles) {
  const r = ROAMERS[region]
  if (!r || nobles[r.after] !== 'caught') return []
  return r.species.filter((id) => nobles[roamKey(id)] !== 'caught')
}

/** A roaming legendary as a wild Pokémon (like scanForPokemon's): a bit above your partner's level. */
export function makeRoamer(id, partnerLevel, items, dexStats) {
  const item = items?.find((i) => i.id === id) ?? { id, name: `pokemon-${id}` }
  const stats = dexStats?.stats?.[id] ?? [90, 90, 90, 90, 90, 90]
  return {
    item,
    form: null,
    shape: id,
    name: formatName(item.name),
    activeTime: null,
    level: Math.max(50, Math.min(85, partnerLevel + 5)),
    types: dexStats?.types?.[id] ?? ['normal'],
    stats,
    total: stats.reduce((a, b) => a + b, 0),
    rarity: 'legendary',
    captureRate: 3,
    noble: roamKey(id), // (no ball works till it's beaten; then any ball, 100%)
    roaming: true,
  }
}
