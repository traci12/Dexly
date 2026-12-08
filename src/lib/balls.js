import { itemEvolution } from './evolution.js'

// Every Poké Ball (bag.js has the first four: Poké, Great, Ultra, Master). The Poké Mart sells them
// all but the Master Ball (and the Strange and Cherish Balls, which aren't in Dexly) — the Beast
// Ball once you're Alola's Champion. Each has its own catch rate, some depending on the battle
// (`ballBonus`): the Net Ball for Bug and Water types, the Quick Ball on the first turn…
//
// Hisui: the Pokémon there are caught only with Hisui's own balls (kind 'hisui-ball'), and those
// work nowhere else. Its Noble Pokémon — and Arceus and Giratina — only with an Origin Ball (100%).

const ball = (name, price, bonus, about, extra = {}) => ({ name, price, kind: 'ball', bonus, about, ...extra })
const hisui = (name, price, bonus, about, extra = {}) => ({ name, price, kind: 'hisui-ball', bonus, about, ...extra })

export const BALL_ITEMS = {
  'premier-ball': ball('Premier Ball', 200, 1, 'A somewhat rare ball made to commemorate an event. Works like a Poké Ball.'),
  'safari-ball': ball('Safari Ball', 500, 1.5, 'A special ball from the Safari Zone: ×1.5 catch.'),
  'sport-ball': ball('Sport Ball', 500, 1.5, 'A ball from the Bug-Catching Contest: ×1.5 catch.'),
  'net-ball': ball('Net Ball', 1000, 1, 'Works best on Bug- and Water-type Pokémon: ×3.5 catch.'),
  'dive-ball': ball('Dive Ball', 1000, 1, 'Made for Pokémon of the sea: ×3.5 catch on Water types.'),
  'lure-ball': ball('Lure Ball', 1000, 1, 'Made for Pokémon hooked by a rod: ×4 catch on Water types.'),
  'nest-ball': ball('Nest Ball', 1000, 1, 'Works better the lower the wild Pokémon’s level (up to ×4 below Lv. 30).'),
  'repeat-ball': ball('Repeat Ball', 1000, 1, 'Works best on a species you’ve caught before: ×3.5 catch.'),
  'timer-ball': ball('Timer Ball', 1000, 1, 'Works better the longer the battle goes on (up to ×4 by turn 10).'),
  'quick-ball': ball('Quick Ball', 1000, 1, 'Thrown on the first turn of a battle: ×5 catch.'),
  'dusk-ball': ball('Dusk Ball', 1000, 1, 'Works best at night: ×3 catch.'),
  'fast-ball': ball('Fast Ball', 1000, 1, 'Works best on fast Pokémon (base Speed 100 or more): ×4 catch.'),
  'level-ball': ball('Level Ball', 1000, 1, 'The higher your Pokémon’s level is than the wild one’s, the better (up to ×8).'),
  'heavy-ball': ball('Heavy Ball', 1000, 1, 'Works best on heavy Rock-, Steel- and Ground-type Pokémon: ×2.5 catch.'),
  'love-ball': ball('Love Ball', 1000, 1, 'Works best on a Pokémon of the same species as yours in battle: ×8 catch.'),
  'moon-ball': ball('Moon Ball', 1000, 1, 'Works best on Pokémon that evolve with a Moon Stone: ×4 catch.'),
  'dream-ball': ball('Dream Ball', 1000, 1, 'Works best on a sleeping Pokémon: ×4 catch.'),
  'friend-ball': ball('Friend Ball', 1000, 1, 'The Pokémon caught in it starts out friendly toward you.'),
  'luxury-ball': ball('Luxury Ball', 3000, 1, 'A comfortable ball: the Pokémon caught in it grows friendly quickly.'),
  'heal-ball': ball('Heal Ball', 300, 1, 'A remedial ball: the Pokémon caught in it arrives fully healthy.'),
  'beast-ball': ball('Beast Ball', 1000, 0.1, 'Made for Ultra Beasts: ×5 catch on them — but ×0.1 on anything else.', {
    afterChampion: 'alola',
  }),
  // Hisui's own (they only work there)
  'lapoke-ball': hisui('Poké Ball (Hisui)', 200, 1, 'A Hisuian ball for catching wild Pokémon — it only works in Hisui.', { sprite: 'lapoke-ball' }),
  'lagreat-ball': hisui('Great Ball (Hisui)', 600, 1.5, 'A Hisuian ball: ×1.5 catch. Only works in Hisui.'),
  'laultra-ball': hisui('Ultra Ball (Hisui)', 1000, 2.25, 'A Hisuian ball: ×2.25 catch. Only works in Hisui.'),
  'lafeather-ball': hisui('Feather Ball', 400, 1, 'A Hisuian ball for Pokémon in flight: ×2 catch on Flying types. Only works in Hisui.'),
  'lawing-ball': hisui('Wing Ball', 800, 1, 'A Hisuian ball for Pokémon in flight: ×2.5 catch on Flying types. Only works in Hisui.'),
  'lajet-ball': hisui('Jet Ball', 1200, 1, 'A Hisuian ball for Pokémon in flight: ×3 catch on Flying types. Only works in Hisui.'),
  'laheavy-ball': hisui('Heavy Ball (Hisui)', 400, 1, 'A Hisuian ball for Pokémon on the ground: ×1.5 catch on non-Flying types. Only works in Hisui.'),
  'laleaden-ball': hisui('Leaden Ball', 800, 1, 'A Hisuian ball for Pokémon on the ground: ×2 catch on non-Flying types. Only works in Hisui.'),
  'lagigaton-ball': hisui('Gigaton Ball', 1200, 1, 'A Hisuian ball for Pokémon on the ground: ×2.75 catch on non-Flying types. Only works in Hisui.'),
  // the only ball that holds Hisui's Noble Pokémon, Arceus and Giratina (never sold — Rotom has them)
  'laorigin-ball': hisui('Origin Ball', 0, 255, 'A ball with mysterious power: it holds the Noble Pokémon, Arceus and Giratina — 100%. Only works in Hisui.', {
    master: true,
    event: true,
    notSold: true,
  }),
}

export const ORIGIN_BALL = 'laorigin-ball'
// every ball, in the order the Bag shows them
export const BALL_IDS = [
  'master-ball',
  'poke-ball',
  'great-ball',
  'ultra-ball',
  ...Object.keys(BALL_ITEMS).filter((id) => BALL_ITEMS[id].kind === 'ball'),
  ...Object.keys(BALL_ITEMS).filter((id) => BALL_ITEMS[id].kind === 'hisui-ball'),
]
export const isHisuiBall = (id) => BALL_ITEMS[id]?.kind === 'hisui-ball'
/** Whether a ball works in `region`: Hisui's own only in Hisui, the others everywhere else. */
export const ballWorksIn = (id, region) => (region === 'hisui' ? isHisuiBall(id) : !isHisuiBall(id))

// the Ultra Beasts (Beast Ball)
const ULTRA_BEASTS = new Set([793, 794, 795, 796, 797, 798, 799, 803, 804, 805, 806])

/**
 * A ball's catch rate now: `bonus` for most; for the others, it depends — `ctx`: { wild (its
 * item.id, level, types, stats), foe (its battle state: status), turn (1 = the first), night,
 * myLevel, mySpecies, caughtBefore, dexStats }.
 */
export function ballBonus(id, base, ctx = {}) {
  const { wild, foe, turn = 1, night = false, myLevel = 1, mySpecies = null, caughtBefore = false, dexStats = null } = ctx
  const types = wild?.types ?? []
  const has = (type) => types.includes(type)
  const level = wild?.level ?? 1
  switch (id) {
    case 'net-ball':
      return has('bug') || has('water') ? 3.5 : 1
    case 'dive-ball':
      return has('water') ? 3.5 : 1
    case 'lure-ball':
      return has('water') ? 4 : 1
    case 'nest-ball':
      return level < 30 ? Math.max(1, Math.min(4, (41 - level) / 10)) : 1
    case 'repeat-ball':
      return caughtBefore ? 3.5 : 1
    case 'timer-ball':
      return Math.min(4, 1 + (Math.max(1, turn) - 1) * 0.3)
    case 'quick-ball':
      return turn <= 1 ? 5 : 1
    case 'dusk-ball':
      return night ? 3 : 1
    case 'fast-ball':
      return (wild?.stats?.[5] ?? 0) >= 100 ? 4 : 1
    case 'level-ball':
      return myLevel >= level * 4 ? 8 : myLevel >= level * 2 ? 4 : myLevel > level ? 2 : 1
    case 'heavy-ball':
      return has('rock') || has('steel') || has('ground') ? 2.5 : 1
    case 'love-ball':
      return mySpecies && mySpecies === wild?.item?.id ? 8 : 1
    case 'moon-ball':
      return wild && itemEvolution(dexStats, wild.item?.id, 'moon-stone') ? 4 : 1
    case 'dream-ball':
      return foe?.status === 'slp' ? 4 : 1
    case 'beast-ball':
      return ULTRA_BEASTS.has(wild?.item?.id) ? 5 : 0.1
    case 'lafeather-ball':
      return has('flying') ? 2 : 1
    case 'lawing-ball':
      return has('flying') ? 2.5 : 1
    case 'lajet-ball':
      return has('flying') ? 3 : 1
    case 'laheavy-ball':
      return has('flying') ? 1 : 1.5
    case 'laleaden-ball':
      return has('flying') ? 1 : 2
    case 'lagigaton-ball':
      return has('flying') ? 1 : 2.75
    default:
      return base
  }
}

/** How friendly a Pokémon caught in this ball starts out (affection 0–100). */
export const caughtAffection = (id) => (id === 'friend-ball' ? 50 : id === 'luxury-ball' ? 25 : 0)
