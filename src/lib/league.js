import { useSyncExternalStore } from 'react'

import { REGION_ADJECTIVE, regionalFormOf } from './dexStats.js'
import { abilityList, wildAbilitySlot } from './abilities.js'
import { formatName } from './pokeapi.js'
import { readPref, writePref } from './prefs.js'
import { heldFor } from './trainers.js'
import { leaderArt } from './leaderArt.js'

// Gym battles and the Pokémon League, region by region (the Adventure's League panel). Beat the
// 8 Gyms in order for their Badges; with all 8, take on the Elite Four one after another and then
// the Champion — lose along the way and the League challenge starts over. Hisui has no Gyms yet.
// (Alola has Island Trials instead: its "Badges" are Z-Crystals.)
//
// Each opponent: [name, look ('m' | 'f' — its sprite for now), type, badge name (Gyms), Pokémon,
// and its own title where it isn't the usual one (Alola: Hapu is a Kahuna)]

const L = (name, look, type, badge, team, title = null) => ({ name, look, type, badge, team, title })

export const LEAGUES = {
  kanto: {
    gyms: [
      L('Brock', 'm', 'rock', 'Boulder Badge', [74, 95]),
      L('Misty', 'f', 'water', 'Cascade Badge', [120, 121]),
      L('Lt. Surge', 'm', 'electric', 'Thunder Badge', [100, 25, 26]),
      L('Erika', 'f', 'grass', 'Rainbow Badge', [71, 114, 45]),
      L('Koga', 'm', 'poison', 'Soul Badge', [109, 89, 109, 110]),
      L('Sabrina', 'f', 'psychic', 'Marsh Badge', [64, 122, 49, 65]),
      L('Blaine', 'm', 'fire', 'Volcano Badge', [58, 77, 78, 59]),
      L('Giovanni', 'm', 'ground', 'Earth Badge', [111, 51, 31, 34, 112]),
    ],
    elite: [
      L('Lorelei', 'f', 'ice', null, [87, 91, 80, 124, 131]),
      L('Bruno', 'm', 'fighting', null, [95, 107, 106, 95, 68]),
      L('Agatha', 'f', 'ghost', null, [94, 42, 93, 24, 94]),
      L('Lance', 'm', 'dragon', null, [130, 148, 148, 142, 149]),
    ],
    champion: L('Blue', 'm', 'normal', null, [18, 65, 112, 130, 59, 3]),
  },
  johto: {
    gyms: [
      L('Falkner', 'm', 'flying', 'Zephyr Badge', [16, 17]),
      L('Bugsy', 'm', 'bug', 'Hive Badge', [11, 14, 123]),
      L('Whitney', 'f', 'normal', 'Plain Badge', [35, 241]),
      L('Morty', 'm', 'ghost', 'Fog Badge', [92, 93, 93, 94]),
      L('Chuck', 'm', 'fighting', 'Storm Badge', [57, 62]),
      L('Jasmine', 'f', 'steel', 'Mineral Badge', [81, 81, 208]),
      L('Pryce', 'm', 'ice', 'Glacier Badge', [86, 87, 221]),
      L('Clair', 'f', 'dragon', 'Rising Badge', [148, 148, 148, 230]),
    ],
    elite: [
      L('Will', 'm', 'psychic', null, [178, 124, 103, 80, 178]),
      L('Koga', 'm', 'poison', null, [168, 49, 205, 89, 169]),
      L('Bruno', 'm', 'fighting', null, [237, 106, 107, 95, 68]),
      L('Karen', 'f', 'dark', null, [197, 45, 94, 198, 229]),
    ],
    champion: L('Lance', 'm', 'dragon', null, [130, 149, 6, 142, 149]),
  },
  hoenn: {
    gyms: [
      L('Roxanne', 'f', 'rock', 'Stone Badge', [74, 299]),
      L('Brawly', 'm', 'fighting', 'Knuckle Badge', [66, 296]),
      L('Wattson', 'm', 'electric', 'Dynamo Badge', [100, 309, 82, 310]),
      L('Flannery', 'f', 'fire', 'Heat Badge', [218, 322, 324]),
      L('Norman', 'm', 'normal', 'Balance Badge', [327, 288, 264, 289]),
      L('Winona', 'f', 'flying', 'Feather Badge', [333, 357, 279, 227, 334]),
      L('Tate & Liza', 'f', 'psychic', 'Mind Badge', [344, 178, 337, 338]),
      L('Juan', 'm', 'water', 'Rain Badge', [370, 340, 364, 342, 230]),
    ],
    elite: [
      L('Sidney', 'm', 'dark', null, [262, 275, 332, 342, 359]),
      L('Phoebe', 'f', 'ghost', null, [356, 354, 302, 354, 356]),
      L('Glacia', 'f', 'ice', null, [364, 362, 364, 362, 365]),
      L('Drake', 'm', 'dragon', null, [372, 334, 230, 330, 373]),
    ],
    champion: L('Steven', 'm', 'steel', null, [227, 344, 306, 346, 348, 376]),
    // …and then a surprise: Wallace, a second Champion, right after Steven — beat both to be Champion
    champions: [
      L('Steven', 'm', 'steel', null, [227, 344, 306, 346, 348, 376]),
      L('Wallace', 'm', 'water', null, [321, 73, 272, 340, 130, 350]),
    ],
  },
  sinnoh: {
    gyms: [
      L('Roark', 'm', 'rock', 'Coal Badge', [74, 95, 408]),
      L('Gardenia', 'f', 'grass', 'Forest Badge', [420, 387, 407]),
      L('Maylene', 'f', 'fighting', 'Cobble Badge', [307, 67, 448]),
      L('Crasher Wake', 'm', 'water', 'Fen Badge', [130, 195, 419]),
      L('Fantina', 'f', 'ghost', 'Relic Badge', [355, 93, 429]),
      L('Byron', 'm', 'steel', 'Mine Badge', [82, 208, 411]),
      L('Candice', 'f', 'ice', 'Icicle Badge', [215, 221, 460, 478]),
      L('Volkner', 'm', 'electric', 'Beacon Badge', [26, 424, 224, 405]),
    ],
    elite: [
      L('Aaron', 'm', 'bug', null, [269, 267, 416, 214, 452]),
      L('Bertha', 'f', 'ground', null, [195, 185, 76, 340, 450]),
      L('Flint', 'm', 'fire', null, [78, 208, 426, 428, 392]),
      L('Lucian', 'm', 'psychic', null, [122, 203, 308, 65, 437]),
    ],
    champion: L('Cynthia', 'f', 'dragon', null, [442, 407, 423, 448, 350, 445]),
  },
  unova: {
    gyms: [
      L('Cilan', 'm', 'grass', 'Trio Badge', [506, 511]),
      L('Lenora', 'f', 'normal', 'Basic Badge', [507, 505]),
      L('Burgh', 'm', 'bug', 'Insect Badge', [544, 557, 542]),
      L('Elesa', 'f', 'electric', 'Bolt Badge', [587, 587, 523]),
      L('Clay', 'm', 'ground', 'Quake Badge', [552, 536, 530]),
      L('Skyla', 'f', 'flying', 'Jet Badge', [528, 521, 581]),
      L('Brycen', 'm', 'ice', 'Freeze Badge', [583, 615, 614]),
      L('Drayden', 'm', 'dragon', 'Legend Badge', [611, 621, 612]),
    ],
    elite: [
      L('Shauntal', 'f', 'ghost', null, [563, 593, 623, 609]),
      L('Marshal', 'm', 'fighting', null, [538, 539, 620, 534]),
      L('Grimsley', 'm', 'dark', null, [560, 510, 553, 625]),
      L('Caitlin', 'f', 'psychic', null, [579, 518, 561, 576]),
    ],
    champion: L('Alder', 'm', 'bug', null, [617, 626, 621, 584, 589, 637]),
    // …and a surprise after Alder: Iris, a second Champion (Black 2 / White 2)
    champions: [
      L('Alder', 'm', 'bug', null, [617, 626, 621, 584, 589, 637]),
      L('Iris', 'f', 'dragon', null, [635, 621, 306, 567, 131, 612]),
    ],
  },
  kalos: {
    gyms: [
      L('Viola', 'f', 'bug', 'Bug Badge', [283, 666]),
      L('Grant', 'm', 'rock', 'Cliff Badge', [698, 696]),
      L('Korrina', 'f', 'fighting', 'Rumble Badge', [619, 67, 701]),
      L('Ramos', 'm', 'grass', 'Plant Badge', [189, 70, 673]),
      L('Clemont', 'm', 'electric', 'Voltage Badge', [587, 82, 695]),
      L('Valerie', 'f', 'fairy', 'Fairy Badge', [303, 122, 700]),
      L('Olympia', 'f', 'psychic', 'Psychic Badge', [561, 199, 678]),
      L('Wulfric', 'm', 'ice', 'Iceberg Badge', [460, 615, 713]),
    ],
    elite: [
      L('Malva', 'f', 'fire', null, [668, 324, 609, 663]),
      L('Siebold', 'm', 'water', null, [693, 121, 130, 689]),
      L('Wikstrom', 'm', 'steel', null, [707, 476, 212, 681]),
      L('Drasna', 'f', 'dragon', null, [691, 621, 334, 715]),
    ],
    champion: L('Diantha', 'f', 'fairy', null, [701, 697, 699, 711, 706, 282]),
  },
  alola: {
    trials: true,
    gyms: [
      L('Ilima', 'm', 'normal', 'Normalium Z', [734, 235, 735]),
      L('Lana', 'f', 'water', 'Waterium Z', [746, 752]),
      L('Kiawe', 'm', 'fire', 'Firium Z', [757, 758]),
      L('Mallow', 'f', 'grass', 'Grassium Z', [753, 754]),
      L('Sophocles', 'm', 'electric', 'Electrium Z', [737, 777, 738]),
      L('Acerola', 'f', 'ghost', 'Ghostium Z', [302, 778]),
      L('Mina', 'f', 'fairy', 'Fairium Z', [210, 743]),
      L('Hapu', 'f', 'ground', 'Groundium Z', [51, 423, 330, 750], 'Kahuna'),
    ],
    elite: [
      L('Hala', 'm', 'fighting', null, [297, 57, 760, 62, 740]),
      L('Olivia', 'f', 'rock', null, [369, 703, 76, 476, 745]),
      // (Acerola is one of Alola's Trial Captains: Molayne takes her place, as in Ultra Sun / Ultra Moon)
      L('Molayne', 'm', 'steel', null, [707, 625, 462, 376, 51]),
      L('Kahili', 'f', 'flying', null, [227, 169, 741, 630, 733]),
    ],
    champion: L('Kukui', 'm', 'normal', null, [745, 38, 628, 462, 143, 727]),
    // a surprise on the way in: Kahuna Nanu blocks the path before the Elite Four (part of the run)
    gatekeeper: L('Nanu', 'm', 'dark', null, [302, 553, 53], 'Kahuna'),
  },
  galar: {
    gyms: [
      L('Milo', 'm', 'grass', 'Grass Badge', [829, 830]),
      L('Nessa', 'f', 'water', 'Water Badge', [118, 846, 834]),
      L('Kabu', 'm', 'fire', 'Fire Badge', [38, 59, 851]),
      L('Bea', 'f', 'fighting', 'Fighting Badge', [237, 675, 865, 68]),
      L('Opal', 'f', 'fairy', 'Fairy Badge', [110, 303, 468, 869]),
      L('Gordie', 'm', 'rock', 'Rock Badge', [689, 213, 874, 839]),
      L('Piers', 'm', 'dark', 'Dark Badge', [560, 687, 435, 862]),
      L('Raihan', 'm', 'dragon', 'Dragon Badge', [330, 526, 844, 884]),
    ],
    // (Galar's League is the Champion Cup: rivals and other top Trainers, then the Champion)
    elite: [
      L('Marnie', 'f', 'dark', null, [510, 454, 560, 877, 861]),
      L('Hop', 'm', 'normal', null, [832, 871, 143, 823, 812]),
      L('Bede', 'm', 'fairy', null, [303, 282, 78, 858]),
      // (Bea holds the Fighting Gym here, so Allister, Shield's Ghost Gym Leader, joins the Cup)
      L('Allister', 'm', 'ghost', null, [562, 778, 864, 94]),
    ],
    champion: L('Leon', 'm', 'fire', null, [681, 887, 612, 537, 866, 6]),
    // …and a surprise after Leon: Mustard, the former Champion of the Isle of Armor's dojo
    champions: [
      L('Leon', 'm', 'fire', null, [681, 887, 612, 537, 866, 6]),
      L('Mustard', 'm', 'fighting', null, [701, 448, 620, 784, 534, 892]),
    ],
  },
  paldea: {
    gyms: [
      L('Katy', 'f', 'bug', 'Bug Badge', [919, 917, 216]),
      L('Brassius', 'm', 'grass', 'Grass Badge', [548, 928, 185]),
      L('Iono', 'f', 'electric', 'Electric Badge', [940, 939, 404, 429]),
      L('Kofu', 'm', 'water', 'Water Badge', [976, 961, 740]),
      L('Larry', 'm', 'normal', 'Normal Badge', [775, 982, 398]),
      L('Ryme', 'f', 'ghost', 'Ghost Badge', [354, 778, 972, 849]),
      L('Tulip', 'f', 'psychic', 'Psychic Badge', [981, 282, 956, 671]),
      L('Grusha', 'm', 'ice', 'Ice Badge', [873, 614, 975, 334]),
    ],
    elite: [
      L('Rika', 'f', 'ground', null, [340, 323, 232, 51, 980]),
      L('Poppy', 'f', 'steel', null, [879, 462, 437, 823, 959]),
      // (Larry is a Gym Leader too, just as in Scarlet / Violet: Normal at his Gym, Flying here)
      L('Larry', 'm', 'flying', null, [357, 741, 334, 973, 398]),
      L('Hassel', 'm', 'dragon', null, [715, 612, 691, 841, 998]),
    ],
    champion: L('Geeta', 'f', 'rock', null, [956, 673, 976, 713, 983, 970]),
    // …and a surprise after Geeta: Nemona, your rival, now a Champion herself — her ace is the
    // Paldea starter whose type beats yours (see NEMONA_ACE)
    champions: [
      L('Geeta', 'f', 'rock', null, [956, 673, 976, 713, 983, 970]),
      L('Nemona', 'f', 'electric', null, [745, 706, 982, 968, 923, 908]),
    ],
  },
}

// Unova's first Gym, the Striaton City Gym: which of the three brothers you face depends on your
// starter — the one whose type beats it (Black / White): Grass → Chili, Fire → Cress, Water → Cilan
const STRIATON = {
  grass: L('Chili', 'm', 'fire', 'Trio Badge', [506, 513]),
  fire: L('Cress', 'm', 'water', 'Trio Badge', [506, 515]),
  water: L('Cilan', 'm', 'grass', 'Trio Badge', [506, 511]),
}

// Nemona's ace: the Paldea starter that beats yours — Grass → Skeledirge, Fire → Quaquaval, Water → Meowscarada
const NEMONA_ACE = { grass: 911, fire: 914, water: 908 }
const withNemonaAce = (leader, starter) =>
  leader?.name === 'Nemona' && NEMONA_ACE[starter]
    ? { ...leader, team: [...leader.team.slice(0, -1), NEMONA_ACE[starter]] }
    : leader

/** A region's 8 Gyms, with Unova's first one chosen by your starter's type (`starter`: starterType()). */
export const gymsOf = (region, starter = null) => {
  const league = leagueOf(region)
  if (!league) return []
  return region === 'unova' && STRIATON[starter] ? [STRIATON[starter], ...league.gyms.slice(1)] : league.gyms
}

export const GYM_COUNT = 8
export const ELITE_COUNT = 4
// Levels climb Gym by Gym (the last Pokémon, their ace, 2 higher)
const GYM_LEVELS = [12, 18, 24, 30, 36, 42, 48, 54]
const ELITE_LEVELS = [58, 60, 62, 64]
const CHAMPION_LEVEL = 68

export const leagueOf = (region) => LEAGUES[region] ?? null
/** Their title: the leader's own (`leader.title`, e.g. Kahuna) or the usual one for that challenge. */
export const titleOf = (region, kind, leader = null) =>
  leader?.title ??
  (kind === 'champion'
    ? 'Champion'
    : kind === 'elite'
      ? region === 'galar'
        ? 'Champion Cup'
        : 'Elite Four'
      : leagueOf(region)?.trials
        ? 'Trial Captain'
        : 'Gym Leader')
/** The Champions you face after the Elite Four, in order (Hoenn: Steven, then Wallace). */
export const championsOf = (region) => {
  const league = leagueOf(region)
  return league ? (league.champions ?? [league.champion]) : []
}
/** The League's battles one after another: the Elite Four, then the Champion(s). */
export const leagueSteps = (region) => ELITE_COUNT + championsOf(region).length
export const leaderOf = (region, kind, index, starter = null) => {
  const league = leagueOf(region)
  if (!league) return null
  if (kind === 'gate') return league.gatekeeper ?? null
  return kind === 'champion'
    ? withNemonaAce(championsOf(region)[index], starter)
    : kind === 'elite'
      ? league.elite[index]
      : gymsOf(region, starter)[index]
}
/** The League battle you're on: { kind, index } (step: 0 = the first of the Elite Four). */
export const leagueStep = (step) =>
  step >= ELITE_COUNT ? { kind: 'champion', index: step - ELITE_COUNT } : { kind: 'elite', index: step }

// ---------- your progress: { [region]: { badges: { [gym]: date }, elite: next League battle (0 = the first
// of the Elite Four), champion: date, hall: [...], team: how your team stands mid-League (no healing) } }
let state = readPref('league', {})
const listeners = new Set()
const today = () => new Date().toLocaleDateString('en-CA') // (your local date, YYYY-MM-DD)

function save(next) {
  state = next
  writePref('league', state)
  listeners.forEach((listener) => listener())
}
const regionState = (region) => ({
  badges: {},
  elite: 0,
  champion: null,
  hall: [],
  team: null,
  rematchGyms: 0,
  ...(state[region] ?? {}),
})
const update = (region, change) =>
  save({ ...state, [region]: { ...regionState(region), ...change(regionState(region)) } })

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
const snapshot = () => state
/** Your League progress, now (outside React). */
export const getLeague = () => state

/** Your League progress in every region (re-renders when it changes). */
export function useLeague() {
  return useSyncExternalStore(subscribe, snapshot)
}

export const progressOf = (league, region) => ({
  badges: {},
  elite: 0,
  champion: null,
  hall: [],
  team: null,
  rematchGyms: 0, // (once you're Champion: the Gyms beaten again this run, in order)
  titleHeld: null, // (false: a former Champion took the title back — win it back next run)
  defenses: 0, // times you've defended your title
  ...(league[region] ?? {}),
})
export const badgeCount = (league, region) => Object.keys(progressOf(league, region).badges).length
/** The Gym you can take on next (in order), or null with all 8 Badges. */
export const nextGym = (league, region) => {
  const { badges } = progressOf(league, region)
  for (let i = 0; i < GYM_COUNT; i++) if (!badges[i]) return i
  return null
}
export const leagueOpen = (league, region) => badgeCount(league, region) >= GYM_COUNT
export const totalBadges = (league) => Object.keys(LEAGUES).reduce((sum, region) => sum + badgeCount(league, region), 0)
export const championships = (league) => Object.keys(LEAGUES).filter((region) => progressOf(league, region).champion)

export const earnBadge = (region, index) =>
  update(region, (r) => ({ badges: { ...r.badges, [index]: r.badges[index] ?? today() } }))
/** You got past the League's gatekeeper (Alola: Nanu) — on to the Elite Four, no healing. */
export const passGate = (region, team = null) => update(region, () => ({ gate: true, team }))
/** On to the next League battle — with your team as it stands now (`team`: teamCondition; no healing). */
export const advanceElite = (region, team = null) =>
  update(region, (r) => ({ elite: Math.min(leagueSteps(region) - 1, r.elite + 1), team }))
/** Lost in the League: start over from the first of the Elite Four (healed). */
export const resetElite = (region) => update(region, () => ({ elite: 0, team: null, gate: false, inLeague: false }))
/**
 * You walked into the Pokémon League (the first Elite Four battle — or its gatekeeper): from here
 * there's no leaving — no other screen, no walking away — until you beat the Champion or lose.
 */
export const enterLeague = (region) => update(region, () => ({ inLeague: true }))
/** The region whose Pokémon League you're in the middle of, or null. */
export const leagueRunOf = (league) => Object.keys(league ?? {}).find((region) => league[region]?.inLeague) ?? null
/**
 * You beat the Champion: you're the Champion, your team enters the Hall of Fame (`beat`: the
 * Champions you beat on the way, by name). Every win is an entry — the last 10 are kept.
 */
export const crownChampion = (region, team, beat = [], defense = false) =>
  update(region, (r) => ({
    elite: 0,
    team: null,
    gate: false,
    inLeague: false,
    champion: r.champion ?? today(),
    titleHeld: true,
    defenses: (r.defenses ?? 0) + (defense ? 1 : 0),
    hall: [...r.hall, { date: today(), team, beat, defense }].slice(-10),
    rematchGyms: 0, // (the next run starts with the Gyms again)
  }))

/**
 * You're the region's Champion now (and still): your next run ends in a title defense — the former
 * Champion(s) challenge you instead. Lose it and they're the Champion again; you're the challenger.
 */
export const holdsTitle = (league, region) => {
  const { champion, titleHeld } = progressOf(league, region)
  return Boolean(champion) && titleHeld !== false
}
/** A former Champion took your title back: the run is over, and next run you're the challenger. */
export const loseTitle = (region) =>
  update(region, () => ({ titleHeld: false, elite: 0, team: null, gate: false, rematchGyms: 0, inLeague: false }))

// ---------- Rematches: once you're a region's Champion, its Gym Leaders (in any order), Elite Four
// and Champions battle you again — fully evolved, six Pokémon each, at Lv. 70 and up
const REMATCH_GYM = 70 // (+ the Gym's place: 70 … 77)
const REMATCH_ELITE = [80, 81, 82, 83]
const REMATCH_GATE = 78
const REMATCH_CHAMPION = 86
const REGION_GEN = { kanto: 1, johto: 2, hoenn: 3, sinnoh: 4, unova: 5, kalos: 6, alola: 7, galar: 8, paldea: 9 }
// Ultra Beasts don't join a Gym Leader's team
const ULTRA_BEASTS = new Set([793, 794, 795, 796, 797, 798, 799, 803, 804, 805, 806])

/** Rematches are on in `region` (you're its Champion). */
export const rematchOn = (league, region) => Boolean(progressOf(league, region).champion)
/**
 * A rematch run: the 8 Gyms again, in order, then the League. The Gym you rematch next (0–7), or
 * null once all 8 are beaten this run (or before you're Champion).
 */
export const nextRematchGym = (league, region) => {
  const { champion, rematchGyms } = progressOf(league, region)
  return champion && rematchGyms < GYM_COUNT ? rematchGyms : null
}
/** The League is open for a rematch run: you're the Champion and you've rematched all 8 Gyms. */
export const rematchLeagueOpen = (league, region) => {
  const { champion, rematchGyms } = progressOf(league, region)
  return Boolean(champion) && rematchGyms >= GYM_COUNT
}
/** You beat Gym `index` again in a rematch run (in order). */
export const beatRematchGym = (region, index) =>
  update(region, (r) => ({ rematchGyms: r.rematchGyms === index ? index + 1 : r.rematchGyms }))

/** `id` evolved as far as it goes (its first evolution each step: Eevee → Vaporeon). */
const fullyEvolved = (dexStats, id) => {
  let at = id
  for (let i = 0; i < 3 && dexStats.evolutions?.[at]?.length; i++) at = dexStats.evolutions[at][0][0]
  return at
}
const baseTotal = (dexStats, id) => (dexStats.stats?.[id] ?? []).reduce((sum, n) => sum + n, 0)

/**
 * A rematch team: the leader's own Pokémon fully evolved, then filled out to six with the strongest
 * fully evolved, non-legendary Pokémon of their type (their own region's first) — their ace stays last.
 */
export function rematchTeam(leader, region, dexStats) {
  const mine = [...new Set(leader.team.map((id) => fullyEvolved(dexStats, id)))]
  const ace = mine.pop()
  const taken = new Set([...mine, ace])
  const gen = REGION_GEN[region]
  const local = (id) => (dexStats.species?.[id]?.[0] === gen ? 1 : 0)
  const pool = Object.keys(dexStats.types ?? {})
    .map(Number)
    .filter((id) => {
      const facts = dexStats.species?.[id]
      return (
        id <= 1025 &&
        !taken.has(id) &&
        !ULTRA_BEASTS.has(id) &&
        facts &&
        !facts[2] &&
        !facts[3] &&
        !facts[5] &&
        dexStats.types[id]?.includes(leader.type)
      )
    })
    .sort((a, b) => local(b) - local(a) || baseTotal(dexStats, b) - baseTotal(dexStats, a) || a - b)
  while (mine.length < 5 && pool.length) mine.push(pool.shift())
  return [...mine, ace]
}

/**
 * A Gym Leader, one of the Elite Four or the Champion, ready to battle (like a Trainer from
 * makeTrainer): their Pokémon at that challenge's levels, sometimes holding a Mega Stone, a
 * Z-Crystal, a Tera Shard…
 */
export function makeLeader({
  region,
  kind,
  index = 0,
  items,
  dexStats,
  starter = null,
  rematch = false,
  defense = false, // (a former Champion challenging you for your title)
  random = Math.random,
}) {
  const leader = leaderOf(region, kind, index, starter)
  if (!leader) return null
  const top = rematch
    ? kind === 'champion'
      ? REMATCH_CHAMPION + index * 3
      : kind === 'elite'
        ? REMATCH_ELITE[index]
        : kind === 'gate'
          ? REMATCH_GATE
          : REMATCH_GYM + index
    : kind === 'champion'
      ? CHAMPION_LEVEL + index * 3
      : kind === 'elite'
        ? ELITE_LEVELS[index]
        : kind === 'gate'
          ? ELITE_LEVELS[0] - 2 // (the gatekeeper: just under the Elite Four)
          : GYM_LEVELS[index]
  const tough = kind === 'gym' && !rematch ? 2 : 3
  const names = new Map(items.map((item) => [item.id, item.name]))
  const team = (rematch ? rematchTeam(leader, region, dexStats) : leader.team).map((speciesId, i, all) => {
    const form = regionalFormOf(dexStats, speciesId, region)
    const shape = form ?? speciesId
    const types = dexStats.types[shape] ?? dexStats.types[speciesId] ?? ['normal']
    const name = formatName(names.get(speciesId) ?? `Pokémon ${speciesId}`)
    return {
      speciesId,
      form,
      shape,
      name: form ? `${REGION_ADJECTIVE[region]} ${name}` : name,
      level: i === all.length - 1 ? top + 2 : top - (all.length - 2 - i),
      types,
      held: heldFor(speciesId, form, types, dexStats, tough, random),
      abilitySlot: wildAbilitySlot(abilityList(dexStats, speciesId, form), random),
    }
  })
  const title = defense ? 'Challenger' : titleOf(region, kind, leader)
  return {
    key: Math.floor(random() * 1e9),
    cls: leader.look === 'f' ? 'acef' : 'ace',
    art: leaderArt(region, leader.name), // (their own picture, where there is one)
    title,
    name: `${title === 'Champion Cup' ? '' : `${title} `}${leader.name}`.trim(),
    ball: kind === 'gym' ? 'great-ball' : 'ultra-ball',
    team,
    league: { region, kind, index, type: leader.type, badge: leader.badge, who: leader.name, rematch, defense },
  }
}

/** Poké Dollars for beating a Gym Leader, the Elite Four, the Champion (a rematch: half again). */
export const leaguePrize = (trainer) =>
  (trainer.league.rematch ? 1.5 : 1) *
  ((trainer.league.kind === 'champion'
    ? 100_000
    : trainer.league.kind === 'elite'
      ? 40_000
      : trainer.league.kind === 'gate'
        ? 30_000
        : 20_000) +
    trainer.team.reduce((sum, m) => sum + m.level * 300, 0))
