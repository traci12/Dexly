import { gymsOf, LEAGUES, progressOf } from './league.js'

// TMs (Technical Machines): beat a Gym Leader (or Trial Captain) for the first time and, with the
// Badge, you get their TM — a move of their type. A TM never runs out: teach it to any Pokémon that
// can learn it, as often as you like. Your TMs follow from your Badges, so Badges won before TMs
// existed count too.

/** Each Gym Leader's TM (a PokéAPI move name). */
export const TM_BY_LEADER = {
  // Kanto
  Brock: 'rock-tomb',
  Misty: 'water-pulse',
  'Lt. Surge': 'thunderbolt',
  Erika: 'giga-drain',
  Koga: 'sludge-bomb',
  Sabrina: 'psychic',
  Blaine: 'fire-blast',
  Giovanni: 'earthquake',
  // Johto
  Falkner: 'roost',
  Bugsy: 'u-turn',
  Whitney: 'body-slam',
  Morty: 'shadow-ball',
  Chuck: 'brick-break',
  Jasmine: 'iron-tail',
  Pryce: 'ice-beam',
  Clair: 'dragon-pulse',
  // Hoenn
  Roxanne: 'rock-slide',
  Brawly: 'bulk-up',
  Wattson: 'shock-wave',
  Flannery: 'overheat',
  Norman: 'facade',
  Winona: 'aerial-ace',
  'Tate & Liza': 'calm-mind',
  Juan: 'surf',
  // Sinnoh
  Roark: 'stone-edge',
  Gardenia: 'energy-ball',
  Maylene: 'drain-punch',
  'Crasher Wake': 'scald',
  Fantina: 'will-o-wisp',
  Byron: 'flash-cannon',
  Candice: 'avalanche',
  Volkner: 'volt-switch',
  // Unova (the first Gym: whichever brother you face)
  Cilan: 'bullet-seed',
  Chili: 'flame-charge',
  Cress: 'waterfall',
  Lenora: 'retaliate',
  Burgh: 'struggle-bug',
  Elesa: 'wild-charge',
  Clay: 'bulldoze',
  Skyla: 'acrobatics',
  Brycen: 'frost-breath',
  Drayden: 'dragon-tail',
  // Kalos
  Viola: 'bug-buzz',
  Grant: 'power-gem',
  Korrina: 'power-up-punch',
  Ramos: 'leaf-blade',
  Clemont: 'thunder',
  Valerie: 'dazzling-gleam',
  Olympia: 'psyshock',
  Wulfric: 'blizzard',
  // Alola (the Trial Captains and Kahuna Hapu)
  Ilima: 'hyper-voice',
  Lana: 'hydro-pump',
  Kiawe: 'flare-blitz',
  Mallow: 'leaf-storm',
  Sophocles: 'discharge',
  Acerola: 'shadow-claw',
  Mina: 'moonblast',
  Hapu: 'earth-power',
  // Galar
  Milo: 'magical-leaf',
  Nessa: 'liquidation',
  Kabu: 'heat-wave',
  Bea: 'close-combat',
  Opal: 'draining-kiss',
  Gordie: 'rock-blast',
  Piers: 'dark-pulse',
  Raihan: 'dragon-claw',
  // Paldea
  Katy: 'x-scissor',
  Brassius: 'trailblaze',
  Iono: 'thunder-punch',
  Kofu: 'aqua-tail',
  Larry: 'double-edge',
  Ryme: 'hex',
  Tulip: 'zen-headbutt',
  Grusha: 'icicle-crash',
}

const moveName = (id) =>
  id
    .split('-')
    .map((w) => (w === 'u' ? 'U' : w[0].toUpperCase() + w.slice(1)))
    .join(' ')
    .replace('U Turn', 'U-turn')
    .replace('X Scissor', 'X-Scissor')
    .replace('Will O Wisp', 'Will-O-Wisp')
    .replace('Power Up Punch', 'Power-Up Punch')

/**
 * Your TMs, from your Badges: [{ move, name, type, from, region, date }] — in the order you'd
 * earn them, region by region (`starter`: starterType(), for Unova's first Gym).
 */
export function tmsOf(league, starter = null) {
  const out = []
  for (const region of Object.keys(LEAGUES)) {
    const { badges } = progressOf(league, region)
    gymsOf(region, starter).forEach((leader, index) => {
      const move = TM_BY_LEADER[leader.name]
      if (move && badges[index]) out.push({ move, name: moveName(move), type: leader.type, from: leader.name, region, date: badges[index] })
    })
  }
  return out
}

/** The TM a Gym Leader gives: { move, name, type } or null. */
export const tmOf = (leader) =>
  TM_BY_LEADER[leader?.name] ? { move: TM_BY_LEADER[leader.name], name: moveName(TM_BY_LEADER[leader.name]), type: leader.type } : null
