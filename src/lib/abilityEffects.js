// What abilities do in battle (lib/battle.js). Abilities are PokéAPI names ('static', 'levitate'…).
// Only the common ones that matter in a one-on-one battle with no weather or switching are here;
// the rest do nothing. "Contact" is approximated: physical moves, minus ones that clearly don't
// touch (Earthquake, Rock Slide, bullets, bones…).

// ×1.5 to moves of its type when its HP is at a third or less
export const PINCH = { blaze: 'fire', torrent: 'water', overgrow: 'grass', swarm: 'bug' }

// moves of a type hit harder
export const TYPE_POWER = {
  'water-bubble': ['water', 2],
  steelworker: ['steel', 1.5],
  'steely-spirit': ['steel', 1.5],
  transistor: ['electric', 1.3],
  'dragons-maw': ['dragon', 1.5],
  'rocky-payload': ['rock', 1.5],
}

// Normal-type moves become this type and hit ×1.2
export const ATE = { pixilate: 'fairy', refrigerate: 'ice', aerilate: 'flying', galvanize: 'electric' }

const ALL = ['brn', 'psn', 'tox', 'par', 'slp', 'frz']
// can't get these statuses (confusion included)
export const STATUS_IMMUNE = {
  insomnia: ['slp'],
  'vital-spirit': ['slp'],
  'sweet-veil': ['slp'],
  limber: ['par'],
  immunity: ['psn', 'tox'],
  'pastel-veil': ['psn', 'tox'],
  'water-veil': ['brn'],
  'water-bubble': ['brn'],
  'thermal-exchange': ['brn'],
  'magma-armor': ['frz'],
  'own-tempo': ['confusion'],
  oblivious: ['confusion'],
  'purifying-salt': ALL,
  comatose: ALL,
}

// moves of a type do nothing to it — and may heal it or raise a stat (or power up its Fire moves)
export const ABSORB = {
  levitate: { type: 'ground' },
  'volt-absorb': { type: 'electric', heal: true },
  'water-absorb': { type: 'water', heal: true },
  'dry-skin': { type: 'water', heal: true },
  'earth-eater': { type: 'ground', heal: true },
  'flash-fire': { type: 'fire', flash: true },
  'well-baked-body': { type: 'fire', stat: ['defense', 2] },
  'lightning-rod': { type: 'electric', stat: ['special-attack', 1] },
  'storm-drain': { type: 'water', stat: ['special-attack', 1] },
  'sap-sipper': { type: 'grass', stat: ['attack', 1] },
  'motor-drive': { type: 'electric', stat: ['speed', 1] },
}

// touching it may give the attacker a status (30%)
export const CONTACT_STATUS = { static: 'par', 'flame-body': 'brn', 'poison-point': 'psn', 'effect-spore': 'spore' }

// it ignores the other Pokémon's abilities that would get in the way of its moves
export const MOLD_BREAKER = new Set(['mold-breaker', 'teravolt', 'turboblaze'])

// a stat-lowering effect from the other Pokémon can't lower these stats
export const STAT_GUARD = {
  'clear-body': 'all',
  'white-smoke': 'all',
  'full-metal-body': 'all',
  'hyper-cutter': 'attack',
  'big-pecks': 'defense',
  'keen-eye': 'accuracy',
}

// Intimidate doesn't work on these
export const INTIMIDATE_PROOF = new Set(['inner-focus', 'oblivious', 'own-tempo', 'scrappy'])

const NO_CONTACT = new Set(['earthquake', 'bulldoze', 'magnitude', 'fling', 'feint', 'beat-up', 'present', 'natural-gift', 'self-destruct', 'explosion', 'poison-sting', 'twineedle', 'fissure', 'sacred-fire', 'freeze-shock', 'diamond-storm', 'thousand-arrows', 'thousand-waves', 'land-s-wrath', 'precipice-blades', 'spirit-shackle', 'pyro-ball', 'scale-shot', 'triple-arrows', 'glaive-rush'])
/** Does this move touch the target? (a physical move that isn't thrown, fired or quaked) */
export const contact = (move) =>
  move.category === 'physical' &&
  !NO_CONTACT.has(move.id) &&
  !/bomb|bullet|shot|slide|quake|blast|missile|bone|spear|stone|rock-|-rock|icicle|seed|sand|spike|tomb|arrow|barrage|throw|toss|egg|axe|storm|avalanche|smash|crash|wave/.test(move.id ?? '')

const PUNCH = /punch|fist|meteor-mash|sky-uppercut|hammer-arm|ice-hammer|double-iron-bash|surging-strikes|wicked-blow|headlong-rush/
const BITE = /bite|fang|crunch|jaw|fishious-rend/
const PULSE = /pulse|aura-sphere/
const SLICE = /slash|cut|blade|cutter|razor|sacred-sword|secret-sword|x-scissor|ceaseless-edge|stone-axe|kowtow|aerial-ace|population-bomb/
const secondary = (move) => (move.ailmentChance > 0 && move.ailmentChance < 100) || move.flinchChance > 0 || (move.statChanges?.length && move.statChance > 0 && move.statChance < 100)

/** Sheer Force: a move with an added effect hits ×1.3 and loses the effect. */
export const sheerForce = (ability, move) => ability === 'sheer-force' && move.category !== 'status' && secondary(move)

/** How much harder its ability makes its move hit (×1 for most). */
export function attackBoost(user, move, physical) {
  const a = user.ability
  let x = 1
  if (PINCH[a] === move.type && user.hp <= user.maxHp / 3) x *= 1.5
  if (TYPE_POWER[a]?.[0] === move.type) x *= TYPE_POWER[a][1]
  if (move.ate) x *= 1.2
  if ((a === 'huge-power' || a === 'pure-power') && physical) x *= 2
  if (a === 'hustle' && physical) x *= 1.5
  if (a === 'guts' && physical && user.status) x *= 1.5
  if (a === 'technician' && move.power <= 60) x *= 1.5
  if (a === 'iron-fist' && PUNCH.test(move.id)) x *= 1.2
  if (a === 'strong-jaw' && BITE.test(move.id)) x *= 1.5
  if (a === 'mega-launcher' && PULSE.test(move.id)) x *= 1.5
  if (a === 'sharpness' && SLICE.test(move.id)) x *= 1.5
  if (a === 'tough-claws' && contact(move)) x *= 1.3
  if (a === 'reckless' && move.drain < 0 && move.id !== 'struggle') x *= 1.2
  if (sheerForce(a, move)) x *= 1.3
  if (a === 'flash-fire' && user.flashFire && move.type === 'fire') x *= 1.5
  return x
}

/** How much its ability softens a hit (×1 for most). `m` is the type effectiveness. */
export function defenseBoost(target, move, physical, m) {
  const a = target.ability
  let x = 1
  if (a === 'thick-fat' && (move.type === 'fire' || move.type === 'ice')) x *= 0.5
  if ((a === 'heatproof' || a === 'water-bubble') && move.type === 'fire') x *= 0.5
  if (a === 'purifying-salt' && move.type === 'ghost') x *= 0.5
  if ((a === 'multiscale' || a === 'shadow-shield') && target.hp === target.maxHp) x *= 0.5
  if ((a === 'filter' || a === 'solid-rock' || a === 'prism-armor') && m >= 2) x *= 0.75
  if (a === 'fur-coat' && physical) x *= 0.5
  if (a === 'ice-scales' && !physical) x *= 0.5
  if (a === 'fluffy' && contact(move)) x *= 0.5
  if (a === 'marvel-scale' && physical && target.status) x *= 2 / 3
  return x
}

/** A move's priority, with Prankster (status moves), Gale Wings (Flying, at full HP) and Triage (healing). */
export function priorityOf(f, move) {
  const p = move.priority ?? 0
  if (f.ability === 'prankster' && move.category === 'status') return p + 1
  if (f.ability === 'gale-wings' && move.type === 'flying' && f.hp === f.maxHp) return p + 1
  if (f.ability === 'triage' && (move.healing > 0 || move.drain > 0)) return p + 3
  return p
}
