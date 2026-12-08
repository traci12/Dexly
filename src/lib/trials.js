import armoredMewtwo from '../assets/legends/mewtwo-armored.png'
import { progressOf } from './league.js'
import { formatName, SPRITES } from './pokeapi.js'

// Legendary trials: places that appear on a region's map once you've become its Champion, each with
// a legendary Pokémon waiting — and its guardians first. One battle, no healing: the guardians one
// after another, then the legendary itself (twice the HP). Beat it and it calms down: any ball
// catches it, 100%. Lose and you can try again; once caught, it's done. Take them on in any order.
// (Hisui's Hall of Origin works the same way: lib/origin.js.) Progress lives with the Nobles'
// (lib/nobles.js): { [id]: 'calmed' | 'caught' }.

const G = (species, name, types, moveSet) => ({ species, name, types, moveSet })

export const TRIALS = {
  // Kanto, once you're its Champion: Team Rocket's experiment — Mewtwo in armor — is out of control
  // in their hideout under Celadon City. Beat it in its armor and the armor shatters; beat the
  // original Mewtwo and it calms down — but only a Master Ball can hold it (Rotom gives you one).
  // You catch the original Mewtwo: the armor is just for this battle.
  mewtwo: {
    region: 'kanto',
    place: 'Rocket Hideout',
    at: [172, 148],
    species: 150,
    name: 'Mewtwo',
    title: "Rocket's Experiment",
    types: ['psychic'],
    moveSet: ['psystrike', 'shadow-ball', 'calm-mind', 'recover'],
    level: 80,
    guardLevel: 80,
    guardians: [
      {
        species: 150,
        name: 'Armored Mewtwo',
        types: ['psychic'],
        moveSet: ['psystrike', 'aura-sphere', 'ice-beam', 'iron-defense'],
        sprite: armoredMewtwo,
      },
    ],
    art: armoredMewtwo, // (the VS scene and its map card: in its armor)
    masterOnly: true, // (only a Master Ball can catch it)
    shatter: true, // (its armor shatters when the first form falls)
    intro:
      "The Rocket Hideout… alarms are blaring. In the lab, Team Rocket's experiment has broken loose — MEWTWO, sealed in armor and out of control!",
    announce:
      "Bzzt?! Emergency broadcast! Team Rocket's secret experiment has gone out of control in their hideout under Celadon City — it's a Pokémon in armor, and it's tearing the place apart! You're the Champion: go to the Rocket Hideout and calm it down! It's on your Kanto map now. KZZZT!",
  },
  // Johto, once you're its Champion: Ho-Oh atop the Bell Tower, guarded by the legendary beasts…
  hooh: {
    region: 'johto',
    place: 'Bell Tower',
    at: [192, 80],
    species: 250,
    name: 'Ho-Oh',
    title: 'Guardian of the Skies',
    types: ['fire', 'flying'],
    moveSet: ['sacred-fire', 'brave-bird', 'earthquake', 'recover'],
    level: 75,
    guardLevel: 72,
    guardians: [
      G(243, 'Raikou', ['electric'], ['thunderbolt', 'extrasensory', 'shadow-ball', 'calm-mind']),
      G(244, 'Entei', ['fire'], ['flare-blitz', 'extreme-speed', 'stone-edge', 'bulk-up']),
      G(245, 'Suicune', ['water'], ['surf', 'ice-beam', 'extrasensory', 'calm-mind']),
    ],
    intro:
      'The Bell Tower rings… the legendary beasts Raikou, Entei and Suicune stand guard — and above them, Ho-Oh blazes in a frenzy!',
  },
  // …and Lugia deep in the Whirl Islands, guarded by the legendary birds
  lugia: {
    region: 'johto',
    place: 'Whirl Islands',
    at: [60, 206],
    species: 249,
    name: 'Lugia',
    title: 'Guardian of the Seas',
    types: ['psychic', 'flying'],
    moveSet: ['aeroblast', 'psychic', 'calm-mind', 'recover'],
    level: 75,
    guardLevel: 72,
    guardians: [
      G(144, 'Articuno', ['ice', 'flying'], ['ice-beam', 'hurricane', 'freeze-dry', 'roost']),
      G(145, 'Zapdos', ['electric', 'flying'], ['thunderbolt', 'drill-peck', 'heat-wave', 'roost']),
      G(146, 'Moltres', ['fire', 'flying'], ['flamethrower', 'hurricane', 'solar-beam', 'roost']),
    ],
    intro:
      'The whirlpools part… the legendary birds Articuno, Zapdos and Moltres swoop down — and from the deep, Lugia rises in a frenzy!',
  },
}
export const TRIAL_FINAL_HP = 2 // (the legendary itself: twice the HP)
export const TRIAL_PRIZE = 200_000

/** The trials in `region`. */
export const trialsIn = (region) =>
  Object.entries(TRIALS)
    .filter(([, t]) => t.region === region)
    .map(([id]) => id)
/** A region's trials are open: you've become its Champion. */
export const trialsOpen = (league, region) => Boolean(progressOf(league, region).champion)

/** The trial as a "trainer" (makeTrainer's shape): the guardians, then the legendary (`trial: id`). */
export function makeTrial(id, dexStats) {
  const t = TRIALS[id]
  if (!t) return null
  const member = (species, name, types, moveSet, level, sprite = null) => ({
    speciesId: species,
    form: null,
    shape: species,
    name,
    level,
    types: dexStats?.types?.[species] ?? types,
    held: [],
    abilitySlot: 1,
    moveSet,
    ...(sprite ? { sprite } : {}), // (its own picture: Armored Mewtwo)
  })
  return {
    key: Math.floor(Math.random() * 1e9),
    cls: 'ace',
    art: t.art ?? `${SPRITES}/other/official-artwork/${t.species}.png`,
    title: t.title,
    name: t.name,
    ball: 'master-ball',
    team: [
      ...t.guardians.map((g) => member(g.species, g.name, g.types, g.moveSet, t.guardLevel, g.sprite)),
      member(t.species, t.name, t.types, t.moveSet, t.level),
    ],
    trial: id,
    shiftText: t.shatter ? 'The armor shatters… the original {name} is revealed!' : '{name} appears!',
  }
}

/** The legendary, calmed, as a wild Pokémon to catch (like makeNoble's — `noble: id`). */
export function makeTrialWild(id, items, dexStats) {
  const t = TRIALS[id]
  if (!t) return null
  const item = items?.find((i) => i.id === t.species) ?? { id: t.species, name: t.name.toLowerCase() }
  const stats = dexStats?.stats?.[t.species] ?? [100, 100, 100, 100, 100, 100]
  return {
    item,
    form: null,
    shape: t.species,
    name: formatName(item.name),
    activeTime: null,
    level: t.level,
    types: dexStats?.types?.[t.species] ?? t.types,
    stats,
    total: stats.reduce((a, b) => a + b, 0),
    rarity: 'legendary',
    captureRate: 3,
    shiny: false,
    abilitySlot: 1,
    hidden: false,
    eggMove: null,
    noble: id, // (caught like a Noble: any ball, 100%)
  }
}
