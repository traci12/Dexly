import { NOBLES } from './nobles.js'
import { formatName, SPRITES } from './pokeapi.js'

// The Hall of Origin (Hisui, atop Mount Coronet): once all five Noble Pokémon are calmed, Rotom
// spots it on the map. Inside waits a frenzied Arceus at Lv. 100 — and it fights as every one of
// its forms in a row (each Plate's type, then its original Normal form, twice as tough), with no
// healing in between. Beat its original form and it calms down: any ball catches it, 100%. Lose and
// you can try again; once it's yours you can still go back for the battle. Catch it and Rotom gives
// you all 17 Plates: held by Arceus, a Plate makes it that type in battle (and its look) — one
// Plate at a time.

export const ARCEUS = 493
export const ORIGIN_LEVEL = 100
export const ORIGIN_PRIZE = 500_000
export const ORIGIN_FINAL_HP = 2 // (its original form: twice the HP)

// [item id, name, type]
export const PLATES = [
  ['fist-plate', 'Fist Plate', 'fighting'],
  ['sky-plate', 'Sky Plate', 'flying'],
  ['toxic-plate', 'Toxic Plate', 'poison'],
  ['earth-plate', 'Earth Plate', 'ground'],
  ['stone-plate', 'Stone Plate', 'rock'],
  ['insect-plate', 'Insect Plate', 'bug'],
  ['spooky-plate', 'Spooky Plate', 'ghost'],
  ['iron-plate', 'Iron Plate', 'steel'],
  ['flame-plate', 'Flame Plate', 'fire'],
  ['splash-plate', 'Splash Plate', 'water'],
  ['meadow-plate', 'Meadow Plate', 'grass'],
  ['zap-plate', 'Zap Plate', 'electric'],
  ['mind-plate', 'Mind Plate', 'psychic'],
  ['icicle-plate', 'Icicle Plate', 'ice'],
  ['draco-plate', 'Draco Plate', 'dragon'],
  ['dread-plate', 'Dread Plate', 'dark'],
  ['pixie-plate', 'Pixie Plate', 'fairy'],
]

/** The Plates as Bag items (lib/bag.js ITEMS): held — only Arceus can use them, one at a time. */
export const PLATE_ITEMS = Object.fromEntries(
  PLATES.map(([id, name, type]) => [
    id,
    {
      name,
      price: 0,
      kind: 'plate',
      event: true,
      plateType: type,
      about: `Held by Arceus: it becomes ${formatName(type)} type in battle — its look and its Judgment too. One Plate at a time.`,
    },
  ]),
)

/** The Hall of Origin is on the map once all five Nobles are calmed. */
export const originOpen = (nobles) => NOBLES.every((_, i) => nobles[i])

/** Arceus's look for a type: '493-fire' (its Normal form: 493). */
export const arceusLook = (type) => (type && type !== 'normal' ? `${ARCEUS}-${type}` : ARCEUS)

/** The type a held Plate gives Arceus, or null (`held`: the item details it holds). */
export const plateTypeOf = (speciesId, held = []) =>
  speciesId === ARCEUS ? (held.find((item) => item?.kind === 'plate')?.plateType ?? null) : null

/** Judgment takes the type of Arceus's Plate (`moves`: move details). */
export const withJudgment = (moves, type) =>
  type ? moves.map((m) => (m.id === 'judgment' ? { ...m, type } : m)) : moves

/**
 * The frenzied Arceus, as a "trainer" whose team is every form of itself: the 17 Plate types, then
 * its original Normal form (makeTrainer's shape — `origin: true`).
 */
export function makeArceusTrial(dexStats) {
  const types = [...PLATES.map(([, , type]) => type), 'normal']
  const team = types.map((type) => ({
    speciesId: ARCEUS,
    form: null,
    shape: arceusLook(type),
    name: type === 'normal' ? 'Arceus' : `${formatName(type)} Arceus`,
    level: ORIGIN_LEVEL,
    types: [type],
    held: [],
    abilitySlot: 1,
    // Judgment (its type), Recover, Calm Mind and Extreme Speed — its original form swaps Calm
    // Mind for Swords Dance
    moveSet: ['judgment', 'recover', type === 'normal' ? 'swords-dance' : 'calm-mind', 'extreme-speed'],
    judgment: type,
  }))
  return {
    key: Math.floor(Math.random() * 1e9),
    cls: 'ace',
    art: `${SPRITES}/other/official-artwork/${ARCEUS}.png`,
    title: 'The Original One',
    name: 'Arceus',
    ball: 'master-ball',
    team,
    origin: true,
    shiftText: 'Arceus shifts its form… {name}!',
    stats: dexStats?.stats?.[ARCEUS] ?? [120, 120, 120, 120, 120, 120],
  }
}

/** Arceus calmed — in its original form — as a wild Pokémon to catch (like makeNoble's). */
export function makeArceusWild(items, dexStats) {
  const item = items?.find((i) => i.id === ARCEUS) ?? { id: ARCEUS, name: 'arceus' }
  const stats = dexStats?.stats?.[ARCEUS] ?? [120, 120, 120, 120, 120, 120]
  return {
    item,
    form: null,
    shape: ARCEUS,
    name: 'Arceus',
    activeTime: null,
    level: ORIGIN_LEVEL,
    types: ['normal'],
    stats,
    total: stats.reduce((a, b) => a + b, 0),
    rarity: 'legendary',
    captureRate: 3,
    shiny: false,
    abilitySlot: 1,
    hidden: false,
    eggMove: null,
    noble: 'origin', // (caught like a Noble: any ball, 100%)
  }
}
