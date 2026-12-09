import { useSyncExternalStore } from 'react'

import armoredMewtwo from '../assets/legends/mewtwo-armored.png'
import { progressOf } from './league.js'
import { formatName, SPRITES } from './pokeapi.js'
import { readPref, writePref } from './prefs.js'

// Legendary trials: places that appear on a region's map once you've become its Champion, each with
// a legendary Pokémon waiting — and its guardians first. One battle, no healing: the guardians one
// after another, then the legendary itself (twice the HP). Beat it and it calms down: any ball
// catches it, 100%. Lose and you can try again; once caught, it's done. Take them on in any order.
// (Hisui's Hall of Origin works the same way: lib/origin.js.) Progress lives with the Nobles'
// (lib/nobles.js): { [id]: 'calmed' | 'caught' }.

const G = (species, name, types, moveSet) => ({ species, name, types, moveSet })

const SINNOH_HALL = [176, 70] // (atop Mount Coronet)
const SLUMBERING_WEALD = [232, 230] // (Galar, past Postwick: Zacian, then Zamazenta)

export const TRIALS = {
  // Galar, once you're its Champion: Dynamax energy floods the region from a Max Raid Den — Eternatus.
  // Beat it, and it becomes Eternamax (Lv. 100, twice the HP); then Zacian and Zamazenta come to your
  // side and strike it for a quarter of its HP each (`allies`). You finish it; any ball catches
  // Eternatus — and with Max Soup to hold, it can Gigantamax into Eternamax (lib/gmax.js).
  eternatus: {
    region: 'galar',
    place: 'Max Raid Den',
    at: [232, 136],
    species: 890,
    form: 10190,
    name: 'Eternatus',
    title: 'The Gigantic Pokémon',
    types: ['poison', 'dragon'],
    moveSet: ['dynamax-cannon', 'sludge-bomb', 'fire-blast', 'shadow-ball'],
    level: 100,
    guardLevel: 100,
    giant: true, // (Eternamax: huge, glowing red)
    finalHp: 1, // (Eternamax's own HP is already enormous — and the heroes take half of it)
    guardians: [
      { species: 890, name: 'Eternatus', types: ['poison', 'dragon'], moveSet: ['dragon-pulse', 'sludge-bomb', 'flamethrower', 'cosmic-power'] },
    ],
    cardText: 'Lv. 100 · Eternatus, then ETERNAMAX — Zacian and Zamazenta strike it for a quarter of its HP each; you finish it, then any ball catches it',
    allies: [
      {
        id: 888,
        form: 10188, // (its Crowned Sword form)
        name: 'Zacian',
        move: 'Behemoth Blade',
        share: 0.25,
        type: 'steel',
        text: 'A howl rings out — ZACIAN charges in, crowned with its Rusted Sword: Zacian, the Crowned Sword, is here to help you! Zacian used Behemoth Blade!',
      },
      {
        id: 889,
        form: 10189, // (its Crowned Shield form)
        name: 'Zamazenta',
        move: 'Behemoth Bash',
        share: 0.25,
        type: 'steel',
        text: 'ZAMAZENTA leaps in beside it, crowned with its Rusted Shield — Zamazenta, the Crowned Shield! Zamazenta used Behemoth Bash!',
      },
    ],
    giftOnCatch: { 'max-soup': 1 },
    caughtText:
      "Gotcha! ETERNATUS was caught! It's been sent to your PC Box — in its original form. Bzzt! Rotom picked up some Max Soup from the den, too (Max Mushrooms!). Give it to Eternatus to hold, and it can Gigantamax into Eternamax in battle! KZZZT!",
    shiftTexts: [
      'The Dynamax energy surges back into it… {name} transforms into ETERNAMAX! Its power is overwhelming!',
    ],
    intro: 'Red light pours out of the Max Raid Den… ETERNATUS rises from the depths, swirling with Dynamax energy!',
    announce:
      "Bzzt?! Galar's sky is glowing red! Huge Dynamax particles are pouring out across the region — making Pokémon Dynamax everywhere! Rotom traced them to a new place: a MAX RAID DEN in the Wild Area. Something enormous is inside… It's on your Galar map! KZZZT!",
  },
  // …then the heroes of Galar, waiting at the Slumbering Weald: Zacian (Crowned Sword), then Zamazenta
  // (Crowned Shield). Beat each and any ball catches it — holding its Rusted Sword / Rusted Shield.
  zacian: {
    region: 'galar',
    place: 'Slumbering Weald',
    at: SLUMBERING_WEALD,
    after: ['eternatus'],
    species: 888,
    form: 10188,
    name: 'Zacian',
    title: 'The Warrior Pokémon',
    types: ['fairy', 'steel'],
    moveSet: ['behemoth-blade', 'play-rough', 'close-combat', 'swords-dance'],
    level: 100,
    guardLevel: 100,
    guardians: [],
    cardText: 'Lv. 100 · its Crowned Sword form (twice the HP) — then any ball catches it, Rusted Sword and all',
    heldOnCatch: ['rusted-sword'],
    formName: 'Crowned Sword form',
    art: `${SPRITES}/other/official-artwork/10188.png`,
    intro: 'Mist fills the Slumbering Weald… ZACIAN steps out, the Rusted Sword gleaming in its jaws — Crowned and ready to fight!',
    announce:
      "Bzzt! The two Pokémon that helped you are waiting in the SLUMBERING WEALD — ZACIAN and ZAMAZENTA, the heroes of Galar! They want to test you in their Crowned forms. Zacian first! It's on your Galar map! Zzt!",
  },
  zamazenta: {
    region: 'galar',
    place: 'Slumbering Weald',
    at: SLUMBERING_WEALD,
    after: ['zacian'],
    species: 889,
    form: 10189,
    name: 'Zamazenta',
    title: 'The Warrior Pokémon',
    types: ['fighting', 'steel'],
    moveSet: ['behemoth-bash', 'close-combat', 'crunch', 'iron-defense'],
    level: 100,
    guardLevel: 100,
    guardians: [],
    cardText: 'Lv. 100 · its Crowned Shield form (twice the HP) — then any ball catches it, Rusted Shield and all',
    heldOnCatch: ['rusted-shield'],
    formName: 'Crowned Shield form',
    art: `${SPRITES}/other/official-artwork/10189.png`,
    intro: 'The mist parts… ZAMAZENTA stands its ground, the Rusted Shield blazing — Crowned and ready to fight!',
    announce: "Bzzt! ZAMAZENTA is waiting for you in the Slumbering Weald — its Crowned Shield is up! Go take it on! Zzt!",
  },
  // Hisui, once you've caught Arceus, Dialga and Palkia: Giratina — in its Origin Forme, frenzied —
  // breaks out of the Distortion World at Turnback Cave. Its Origin Forme first (half again its HP),
  // then its usual form (twice the HP); calm it and any ball catches it — holding the Griseous Core.
  giratina: {
    region: 'hisui',
    place: 'Turnback Cave',
    at: [236, 128],
    after: ['origin', 'dialga', 'palkia'],
    anyTime: true,
    onArrival: 'hisuiGiratinaNews', // (Rotom's news comes when you're next in Hisui — once)
    species: 487,
    name: 'Giratina',
    title: 'The Renegade Pokémon',
    types: ['ghost', 'dragon'],
    moveSet: ['shadow-claw', 'dragon-claw', 'earthquake', 'will-o-wisp'],
    level: 100,
    guardLevel: 100,
    guardians: [
      { species: 487, form: 10007, name: 'Giratina', types: ['ghost', 'dragon'], moveSet: ['shadow-ball', 'draco-meteor', 'aura-sphere', 'earth-power'] },
    ],
    originForme: true,
    frenzied: true, // (its Origin Forme: half again its HP)
    guardHp: 1.5,
    heldOnCatch: ['griseous-core'],
    art: `${SPRITES}/other/official-artwork/10007.png`,
    shiftTexts: ['The Origin Forme’s shadows scatter… {name} returns to its usual form — still frenzied!'],
    intro:
      'The air at Turnback Cave twists and tears… GIRATINA bursts out of the Distortion World in its Origin Forme — and it’s frenzied!',
    announce:
      "Bzzt?! Bzzt?! Something is wrong in Hisui! The sky over Turnback Cave keeps tearing open — it's GIRATINA, the Renegade Pokémon, and it's frenzied! It must have sensed Arceus, Dialga and Palkia together… It's on your Hisui map. Calm it down — and prepare for battle! KZZZT!",
  },
  // Sinnoh, once you've caught Arceus in Hisui's Hall of Origin: an excavation atop Mount Coronet has
  // uncovered what looks like the Hall of Origin. Dialga waits there in its Origin Forme…
  dialga: {
    region: 'sinnoh',
    place: 'Hall of Origin',
    at: SINNOH_HALL,
    after: ['origin'],
    anyTime: true, // (no need to be Sinnoh's Champion)
    onArrival: 'sinnohHallNews', // (Rotom's news comes when you're next in Sinnoh — once)
    species: 483,
    name: 'Dialga',
    title: 'The Temporal Pokémon',
    types: ['steel', 'dragon'],
    moveSet: ['roar-of-time', 'flash-cannon', 'earth-power', 'dragon-pulse'],
    level: 100,
    guardLevel: 100,
    // first in its Origin Forme; beat that and it fights on in its usual form — the one you catch
    guardians: [
      { species: 483, form: 10245, name: 'Dialga', types: ['steel', 'dragon'], moveSet: ['roar-of-time', 'flash-cannon', 'earth-power', 'aura-sphere'] },
    ],
    originForme: true,
    art: `${SPRITES}/other/official-artwork/10245.png`,
    shiftTexts: ['The Origin Forme’s light fades… {name} returns to its usual form — and keeps fighting!'],
    intro: 'Time itself bends in the ancient hall… DIALGA, in its Origin Forme, roars — and the clocks stop!',
    announce:
      "Bzzt?! News from Sinnoh! An excavation atop Mount Coronet has uncovered something… it looks just like the Hall of Origin from Hisui! Rotom's sensors say something is sleeping inside. It's on your Sinnoh map! KZZT!",
  },
  // …then Palkia, in its Origin Forme…
  palkia: {
    region: 'sinnoh',
    place: 'Hall of Origin',
    at: SINNOH_HALL,
    after: ['dialga'],
    anyTime: true,
    species: 484,
    name: 'Palkia',
    title: 'The Spatial Pokémon',
    types: ['water', 'dragon'],
    moveSet: ['spacial-rend', 'hydro-pump', 'earth-power', 'thunderbolt'],
    level: 100,
    guardLevel: 100,
    guardians: [
      { species: 484, form: 10246, name: 'Palkia', types: ['water', 'dragon'], moveSet: ['spacial-rend', 'hydro-pump', 'aura-sphere', 'fire-blast'] },
    ],
    originForme: true,
    art: `${SPRITES}/other/official-artwork/10246.png`,
    shiftTexts: ['The Origin Forme’s light fades… {name} returns to its usual form — and keeps fighting!'],
    intro: 'Space tears open in the ancient hall… PALKIA, in its Origin Forme, steps through the rift!',
    announce:
      "Bzzt?! The space inside the Hall of Origin is twisting — PALKIA has appeared in its Origin Forme! Go back to the Hall of Origin! KZZT!",
    // …and when it's caught, Shaymin comes out of hiding and joins you (with its Gracidea), and
    // Rotom finds the Adamant Crystal and the Lustrous Globe that Dialga and Palkia dropped
    then: 'shaymin',
  },
  // Kalos, once you're its Champion: Team Flare captured the Pokémon of life and destruction — and
  // the destruction Pokémon broke free. First Yveltal, wreaking havoc at the Geosenge ruins…
  yveltal: {
    region: 'kalos',
    place: 'Geosenge Ruins',
    at: [118, 160],
    species: 717,
    name: 'Yveltal',
    title: 'The Destruction Pokémon',
    types: ['dark', 'flying'],
    moveSet: ['oblivion-wing', 'dark-pulse', 'hurricane', 'sucker-punch'],
    level: 76,
    guardLevel: 76,
    guardians: [],
    intro: 'The sky turns red over the Geosenge ruins… YVELTAL, freed from Team Flare, is draining the life from everything around it!',
    announce:
      "Bzzt?! Urgent news from Kalos! Team Flare captured the Pokémon of life and the Pokémon of destruction — but the destruction Pokémon broke free and is wreaking havoc across Kalos! It's at the Geosenge Ruins — it's on your Kalos map. Stop it! KZZZT!",
  },
  // …then Xerneas, still asleep in Team Flare's lab: awaken it (after Yveltal is caught)…
  xerneas: {
    region: 'kalos',
    place: 'Team Flare Lab',
    at: [168, 104],
    after: ['yveltal'],
    species: 716,
    name: 'Xerneas',
    title: 'The Life Pokémon',
    types: ['fairy'],
    moveSet: ['moonblast', 'focus-blast', 'horn-leech', 'calm-mind'],
    level: 76,
    guardLevel: 76,
    guardians: [],
    intro: "Deep in Team Flare's lab, a great tree of light stirs… XERNEAS awakens — confused, and ready to fight!",
    announce:
      "Bzzt! Yveltal is safe… but the Life Pokémon is still trapped in Team Flare's lab! Awaken it — only its power can heal Kalos from Yveltal's destruction. The Team Flare Lab is on your Kalos map! KZZT!",
  },
  // …and with both caught, Lumiose City: Zygarde, in all its Formes. It can't be caught — instead,
  // its 10% Forme chooses to join you (Aura Break), and gives you its Mega Stone, the Zygardite.
  zygarde: {
    region: 'kalos',
    place: 'Lumiose City',
    at: [224, 150],
    after: ['yveltal', 'xerneas'],
    species: 718,
    form: 10120, // (its Complete Forme — it Mega Evolves)
    name: 'Zygarde',
    title: 'The Order Pokémon',
    types: ['dragon', 'ground'],
    moveSet: ['thousand-arrows', 'core-enforcer', 'dragon-dance', 'extreme-speed'],
    held: ['zygardite'],
    ability: 'power-construct',
    level: 80,
    guardLevel: 76,
    guardians: [
      { species: 718, form: 10181, name: 'Zygarde 10%', types: ['dragon', 'ground'], moveSet: ['thousand-arrows', 'extreme-speed', 'glare', 'dragon-dance'] },
      { species: 718, name: 'Zygarde 50%', types: ['dragon', 'ground'], moveSet: ['lands-wrath', 'dragon-pulse', 'coil', 'thousand-waves'] },
    ],
    reward: 'zygarde', // (no catch: its 10% Forme joins you, with the Zygardite)
    shiftTexts: ['Zygarde gathers its Cells… it becomes {name}!', 'Zygarde gathers all its Cells… {name} — the Complete Forme!'],
    intro: "Lumiose City is shaking… The Cells scattered across Kalos are gathering at Prism Tower — ZYGARDE, the guardian of the ecosystem, has come to judge the destruction!",
    announce:
      "Bzzt… Xerneas has healed Kalos! But Rotom's sensors are going crazy — the green Cells all over Kalos are gathering in Lumiose City! Something that guards the whole ecosystem is coming… Lumiose City is on your Kalos map! KZZZT!",
  },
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
/** A trial whose legendary fights frenzied (Giratina; Ho-Oh and Lugia "in a frenzy"): its dark aura. */
export const trialFrenzied = (id) => Boolean(TRIALS[id]?.frenzied || /frenz/i.test(TRIALS[id]?.intro ?? ''))
export const trialsIn = (region) =>
  Object.entries(TRIALS)
    .filter(([, t]) => t.region === region)
    .map(([id]) => id)
/** A region's trials are open: you've become its Champion. */
export const trialsOpen = (league, region) => Boolean(progressOf(league, region).champion)
/** This trial is open: you're its region's Champion — and you've caught the ones before it. */
export const trialOpen = (id, league, nobles) =>
  Boolean(TRIALS[id]) &&
  (TRIALS[id].anyTime || trialsOpen(league, TRIALS[id].region)) &&
  (TRIALS[id].after ?? []).every((before) => nobles[before] === 'caught')
// ---------- the trials Rotom has told you about ({ [id]: true }) ----------
// A trial's place shows on your map only once Rotom has introduced it (its news: when it opens, or
// the next time you're in its region — e.g. if you were away, or became Champion before it existed).
let heard = readPref('trialNews', {})
const heardListeners = new Set()
const subscribeHeard = (listener) => {
  heardListeners.add(listener)
  return () => heardListeners.delete(listener)
}
/** The trials Rotom has told you about (re-renders when it changes). */
export const useHeardTrials = () => useSyncExternalStore(subscribeHeard, () => heard)
/** Rotom has told you about these trials. */
export function hearTrials(ids) {
  if (!ids.length || ids.every((id) => heard[id])) return
  heard = { ...heard, ...Object.fromEntries(ids.map((id) => [id, true])) }
  writePref('trialNews', heard)
  heardListeners.forEach((listener) => listener())
}
/** Has Rotom told you about trial `id`? (Already battled it, or heard its news before this was kept: yes.) */
export const trialHeard = (id, heardNow, nobles) =>
  Boolean(heardNow[id] || nobles[id] || (TRIALS[id]?.onArrival && readPref(TRIALS[id].onArrival, false)))

/** The trials that open once `caught` (a trial's id) is caught — with `nobles` before that catch. */
export const trialsAfter = (caught, nobles) =>
  Object.entries(TRIALS)
    .filter(([, t]) => !t.onArrival && t.after?.includes(caught) && t.after.every((b) => b === caught || nobles[b] === 'caught'))
    .map(([id]) => id)

/** The trial as a "trainer" (makeTrainer's shape): the guardians, then the legendary (`trial: id`). */
export function makeTrial(id, dexStats) {
  const t = TRIALS[id]
  if (!t) return null
  const member = (g, level) => ({
    speciesId: g.species,
    form: g.form ?? null,
    shape: g.form ?? g.species,
    name: g.name,
    level,
    ...(g.giant ? { giant: true } : {}), // (Eternamax)
    types: dexStats?.types?.[g.form ?? g.species] ?? g.types,
    held: g.held ?? [],
    abilitySlot: 1,
    ...(g.ability ? { ability: g.ability } : {}), // (Zygarde: Power Construct, so it can Mega Evolve)
    moveSet: g.moveSet,
    ...(g.sprite ? { sprite: g.sprite } : {}), // (its own picture: Armored Mewtwo)
  })
  return {
    key: Math.floor(Math.random() * 1e9),
    cls: 'ace',
    art: t.art ?? `${SPRITES}/other/official-artwork/${t.species}.png`,
    title: t.title,
    name: t.name,
    ball: 'master-ball',
    team: [
      ...t.guardians.map((g) => member(g, t.guardLevel)),
      member(t, t.level),
    ],
    trial: id,
    guardHp: t.guardHp ?? 1, // (a frenzied legendary: its first forms tougher too)
    finalHp: t.finalHp ?? TRIAL_FINAL_HP,
    shiftText: t.shatter ? 'The armor shatters… the original {name} is revealed!' : t.shiftTexts ? null : '{name} appears!',
    shiftTexts: t.shiftTexts ?? null, // (one per switch-in, in order)
    allies: t.allies ?? null, // (Eternatus: Zacian and Zamazenta strike as its last form comes in)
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
