import { useSyncExternalStore } from 'react'

import { regionalFormOf } from './dexStats.js'
import { formatName } from './pokeapi.js'
import { readPref, writePref } from './prefs.js'

// Hisui has no Gyms: its challenge is the five Noble Pokémon (Legends: Arceus), one in each of its
// wild areas, in order. A Noble is frenzied — tougher than any wild Pokémon (twice the HP), and no
// Poké Ball works on it. Calm it down by beating it in battle; then it lets you catch it with any
// ball, 100%. Once calmed you can't battle it again. Nobles can't be found by scanning.

// (`look`: its Hisuian form's Pokémon id, for its sprite)
export const NOBLES = [
  { species: 900, look: 900, name: 'Kleavor', title: 'Lord of the Woods', level: 24, area: 0 },
  { species: 549, look: 10237, name: 'Lilligant', title: 'Lady of the Ridge', level: 32, area: 1 },
  { species: 59, look: 10230, name: 'Arcanine', title: 'Lord of the Hollow', level: 40, area: 2 },
  { species: 101, look: 10232, name: 'Electrode', title: 'Lord of the Isles', level: 48, area: 3 },
  { species: 713, look: 10243, name: 'Avalugg', title: 'Lord of the Tundra', level: 56, area: 4 },
]
export const NOBLE_HP = 2 // (a frenzied Noble's HP, times its usual)
/** Species that are Nobles in `regionId` — they never turn up when you scan there (Kleavor: anywhere). */
export const nobleBlocked = (regionId, id) => id === 900 || (regionId === 'hisui' && NOBLES.some((n) => n.species === id))

/** A Noble, as a wild Pokémon to battle (like scanForPokemon's): its Hisuian form, at its level. */
export function makeNoble(index, items, dexStats) {
  const noble = NOBLES[index]
  if (!noble) return null
  const item = items?.find((i) => i.id === noble.species) ?? { id: noble.species, name: noble.name.toLowerCase() }
  const form = noble.species === 900 ? null : regionalFormOf(dexStats, noble.species, 'hisui')
  const shape = form ?? noble.species
  const types = dexStats.types[shape] ?? dexStats.types[noble.species] ?? ['normal']
  const stats = dexStats.stats[shape] ?? dexStats.stats[noble.species] ?? [80, 80, 80, 80, 80, 80]
  return {
    item,
    form,
    shape,
    name: form ? `Hisuian ${formatName(item.name)}` : formatName(item.name),
    activeTime: null,
    level: noble.level,
    types,
    stats,
    total: stats.reduce((a, b) => a + b, 0),
    rarity: 'legendary', // (a big prize and EXP)
    captureRate: 45,
    shiny: false,
    abilitySlot: 1,
    hidden: false,
    eggMove: null,
    noble: index,
  }
}

// ---------- your progress: { [index]: 'calmed' (beaten — waiting to be caught) | 'caught' } ----------
let state = readPref('nobles', {})
const listeners = new Set()
const save = (next) => {
  state = next
  writePref('nobles', state)
  listeners.forEach((listener) => listener())
}
const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Your Noble progress (re-renders when it changes). */
export const useNobles = () => useSyncExternalStore(subscribe, () => state)
export const nobleState = (nobles, index) => nobles[index] ?? null
/** The Noble you can take on next (in order), or null once all five are calmed. */
export const nextNoble = (nobles) => {
  const i = NOBLES.findIndex((_, index) => !nobles[index])
  return i < 0 ? null : i
}
export const calmNoble = (index) => save({ ...state, [index]: state[index] ?? 'calmed' })
export const catchNoble = (index) => save({ ...state, [index]: 'caught' })
