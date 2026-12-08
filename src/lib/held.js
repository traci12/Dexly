// Held items: one item your Pokémon holds into battle (given from your Bag in the PC Box).
// - Battle items: type boosters (Charcoal: Fire moves ×1.2…), Leftovers, Life Orb, Expert Belt,
//   Muscle Band, Wise Glasses, Quick Claw, Scope Lens, Focus Sash, Shell Bell, berries
//   (used up), Lucky Egg (EXP ×1.5) and Amulet Coin (prize money ×2).
// - Z-Crystals (Firium Z…): once per battle, a move of that type becomes its Z-Move.
// - Mega Stones (Charizardite X…): once per battle, the right Pokémon Mega Evolves — new types
//   and stats until the battle ends.
// All sold only at the Poké Mart. Wild Pokémon don't hold items.

const BOOSTERS = [
  ['silk-scarf', 'Silk Scarf', 'normal'],
  ['charcoal', 'Charcoal', 'fire'],
  ['mystic-water', 'Mystic Water', 'water'],
  ['miracle-seed', 'Miracle Seed', 'grass'],
  ['magnet', 'Magnet', 'electric'],
  ['never-melt-ice', 'Never-Melt Ice', 'ice'],
  ['black-belt', 'Black Belt', 'fighting'],
  ['poison-barb', 'Poison Barb', 'poison'],
  ['soft-sand', 'Soft Sand', 'ground'],
  ['sharp-beak', 'Sharp Beak', 'flying'],
  ['twisted-spoon', 'Twisted Spoon', 'psychic'],
  ['silver-powder', 'Silver Powder', 'bug'],
  ['hard-stone', 'Hard Stone', 'rock'],
  ['spell-tag', 'Spell Tag', 'ghost'],
  ['dragon-fang', 'Dragon Fang', 'dragon'],
  ['black-glasses', 'Black Glasses', 'dark'],
  ['metal-coat', 'Metal Coat', 'steel'],
  ['fairy-feather', 'Fairy Feather', 'fairy'],
]

const cap = (s) => s[0].toUpperCase() + s.slice(1)

export const HELD_ITEMS = {
  ...Object.fromEntries(
    BOOSTERS.map(([id, name, type]) => [
      id,
      { name, price: 1000, kind: 'held', boost: type, about: `Held: ${cap(type)}-type moves are 20% stronger.` },
    ]),
  ),
  leftovers: {
    name: 'Leftovers',
    price: 4000,
    kind: 'held',
    effect: 'leftovers',
    about: 'Held: restores a little HP every turn.',
  },
  'life-orb': {
    name: 'Life Orb',
    price: 4000,
    kind: 'held',
    effect: 'life-orb',
    about: 'Held: moves 30% stronger, but it loses a little HP each attack.',
  },
  'expert-belt': {
    name: 'Expert Belt',
    price: 3000,
    kind: 'held',
    effect: 'expert-belt',
    about: 'Held: super effective moves are 20% stronger.',
  },
  'muscle-band': {
    name: 'Muscle Band',
    price: 2000,
    kind: 'held',
    effect: 'muscle-band',
    about: 'Held: physical moves are 10% stronger.',
  },
  'wise-glasses': {
    name: 'Wise Glasses',
    price: 2000,
    kind: 'held',
    effect: 'wise-glasses',
    about: 'Held: special moves are 10% stronger.',
  },
  'quick-claw': {
    name: 'Quick Claw',
    price: 2000,
    kind: 'held',
    effect: 'quick-claw',
    about: 'Held: sometimes lets it move first.',
  },
  'scope-lens': {
    name: 'Scope Lens',
    price: 2000,
    kind: 'held',
    effect: 'scope-lens',
    about: 'Held: critical hits are twice as likely.',
  },
  'focus-sash': {
    name: 'Focus Sash',
    price: 2500,
    kind: 'held',
    effect: 'focus-sash',
    consumable: true,
    about: 'Held: at full HP, survives a knockout hit with 1 HP (used up).',
  },
  'shell-bell': {
    name: 'Shell Bell',
    price: 3000,
    kind: 'held',
    effect: 'shell-bell',
    about: 'Held: heals 1/8 of the damage it deals.',
  },
  'oran-berry': {
    name: 'Oran Berry',
    price: 100,
    kind: 'held',
    effect: 'berry',
    heal: 10,
    consumable: true,
    about: 'Held: restores 10 HP when HP falls to half (used up).',
  },
  'sitrus-berry': {
    name: 'Sitrus Berry',
    price: 500,
    kind: 'held',
    effect: 'berry',
    healPct: 25,
    consumable: true,
    about: 'Held: restores 1/4 of max HP when HP falls to half (used up).',
  },
  'lum-berry': {
    name: 'Lum Berry',
    price: 800,
    kind: 'held',
    effect: 'lum',
    consumable: true,
    about: 'Held: cures any status condition (burn, poison, paralysis, sleep, freeze, confusion) right away (used up).',
  },
  'lucky-egg': {
    name: 'Lucky Egg',
    price: 3000,
    kind: 'held',
    effect: 'lucky-egg',
    about: 'Held: 50% more EXP from battles.',
  },
  'amulet-coin': {
    name: 'Amulet Coin',
    price: 3000,
    kind: 'held',
    effect: 'amulet-coin',
    about: 'Held: double prize money from wins.',
  },
  // Ogerpon's masks: worn by Ogerpon, its moves are 20% stronger (does nothing for others)
  ...Object.fromEntries(
    [
      ['wellspring-mask', 'Wellspring Mask', 10273],
      ['hearthflame-mask', 'Hearthflame Mask', 10274],
      ['cornerstone-mask', 'Cornerstone Mask', 10275],
    ].map(([id, name, form]) => [
      id,
      { name, price: 10000, kind: 'held', effect: 'mask', maskForm: form, about: 'Held by Ogerpon: its moves are 20% stronger.' },
    ]),
  ),
}

export const OGERPON = 1017

// ---------- Z-Moves ----------

export const Z_MOVES = {
  normal: 'Breakneck Blitz',
  fire: 'Inferno Overdrive',
  water: 'Hydro Vortex',
  grass: 'Bloom Doom',
  electric: 'Gigavolt Havoc',
  ice: 'Subzero Slammer',
  fighting: 'All-Out Pummeling',
  poison: 'Acid Downpour',
  ground: 'Tectonic Rage',
  flying: 'Supersonic Skystrike',
  psychic: 'Shattered Psyche',
  bug: 'Savage Spin-Out',
  rock: 'Continental Crush',
  ghost: 'Never-Ending Nightmare',
  dragon: 'Devastating Drake',
  dark: 'Black Hole Eclipse',
  steel: 'Corkscrew Crash',
  fairy: 'Twinkle Tackle',
}
const CRYSTAL = {
  normal: 'normalium',
  fire: 'firium',
  water: 'waterium',
  grass: 'grassium',
  electric: 'electrium',
  ice: 'icium',
  fighting: 'fightinium',
  poison: 'poisonium',
  ground: 'groundium',
  flying: 'flyinium',
  psychic: 'psychium',
  bug: 'buginium',
  rock: 'rockium',
  ghost: 'ghostium',
  dragon: 'dragonium',
  dark: 'darkinium',
  steel: 'steelium',
  fairy: 'fairium',
}
export const Z_CRYSTALS = Object.fromEntries(
  Object.entries(CRYSTAL).map(([type, stem]) => [
    `${stem}-z`,
    {
      name: `${cap(stem)} Z`,
      price: 5000,
      kind: 'zcrystal',
      zType: type,
      sprite: `${stem}-z--bag`,
      about: `Held: once per battle, a ${cap(type)}-type move becomes ${Z_MOVES[type]}.`,
    },
  ]),
)

// Exclusive Z-Crystals: event items, given out only through Mystery Gift (never in the Poké Mart).
// Each turns one move of one Pokémon (and form) into its own signature Z-Move.
// Pikachu in a Cap (the caps' Pokémon ids, PokéAPI's pokemon table) and Partner Pikachu (the
// starter form, pikachu-starter)
export const CAP_PIKACHU = [10094, 10095, 10096, 10097, 10098, 10099, 10148, 10160, 10158]
export const EVENT_Z_CRYSTALS = {
  'pikashunium-z': {
    name: 'Pikashunium Z',
    price: 0,
    kind: 'zcrystal',
    event: true,
    sprite: 'pikashunium-z--bag',
    zType: 'electric',
    zSpecies: 25,
    zForms: CAP_PIKACHU,
    zFrom: 'thunderbolt',
    zMove: { name: '10,000,000 Volt Thunderbolt', power: 195, critRate: 2, zEffect: 'pikashunium' },
    about:
      'Event item (Mystery Gift only). Held by Pikachu in a Cap or Partner Pikachu: once per battle, Thunderbolt becomes 10,000,000 Volt Thunderbolt — a high-critical-hit Z-Move.',
  },
}

// Signature Z-Crystals: only their own Pokémon can use them. Like every exclusive Z-Crystal, never
// sold at the Poké Mart — only gifts.
export const SIGNATURE_Z_CRYSTALS = {
  'aloraichium-z': {
    name: 'Aloraichium Z',
    price: 0,
    kind: 'zcrystal',
    notSold: true,
    sprite: 'aloraichium-z--bag',
    zType: 'electric',
    zSpecies: 26,
    zForms: [10100],
    zFrom: 'thunderbolt',
    zMove: { name: 'Stoked Sparksurfer', power: 175, ailment: 'paralysis', ailmentChance: 100 },
    about: 'Held by Alolan Raichu: once per battle, Thunderbolt becomes Stoked Sparksurfer — a Z-Move that also paralyzes.',
  },
}

// ---------- Holding several items ----------
// A Pokémon holds up to 6 items (different ones). Their effects all work together in battle. A
// Mega Stone and Max Soup can both be held, but in a battle it either Mega Evolves or Gigantamaxes.
// Experimentchu (a special Alolan Raichu from Mystery Gift) is the exception to the rest: it Mega
// Evolves with Raichunite X or Y, Dynamaxes, and can do it all at once.
export const EXPERIMENTCHU = 'experimentchu'
export const isExperimentchu = (p) => p?.special === EXPERIMENTCHU
/** A Pokémon's held items: item ids (`held` was one id, now a list). */
export const heldIds = (p) => (Array.isArray(p?.held) ? p.held : p?.held ? [p.held] : [])
// Held item slots: 6, unlocked one by one, in order — the first is open from the start. (The
// level 150 and 200 slots wait for Level Break, a feature still to come: the highest level is 100.)
export const HELD_SLOTS = [
  { need: 'free', label: 'Free' },
  { need: 'affection', label: 'Max affection (5 hearts)' },
  { need: 'level', level: 100, label: 'Reach Lv. 100' },
  { need: 'money', cost: 999_999, label: 'Pay ₽999,999' },
  { need: 'level', level: 150, label: 'Reach Lv. 150 (Level Break — coming soon)' },
  { need: 'level', level: 200, label: 'Reach Lv. 200 (Level Break — coming soon)' },
]
export const MAX_AFFECTION = 100

/** How many held item slots it has open (Experimentchu: all of them). */
export const slotsOpen = (p) =>
  isExperimentchu(p) ? HELD_SLOTS.length : Math.min(HELD_SLOTS.length, Math.max(p?.slots ?? 1, heldIds(p).length, 1))
/** How many items it can hold (its open slots). */
export const heldLimit = (p) => slotsOpen(p)
/** Is slot `index`'s requirement met? (`money`: your Poké Dollars) */
export function slotReady(p, index, money = 0) {
  const slot = HELD_SLOTS[index]
  if (!slot || !p) return false
  if (slot.need === 'free') return true
  if (slot.need === 'affection') return (p.affection ?? 0) >= MAX_AFFECTION
  if (slot.need === 'level') return (p.level ?? 0) >= slot.level
  if (slot.need === 'money') return money >= slot.cost
  return false
}

/** Can this Pokémon (species id + form) use its held Z-Crystal at all? Exclusive ones need their Pokémon. */
export const zFits = (item, id, form) =>
  Boolean(item?.zType) && (!item.zSpecies || (item.zSpecies === id && (!item.zForms || item.zForms.includes(form))))

/** Does this held Z-Crystal power up this move? Exclusive crystals take one move; the rest, any damaging move of their type. */
export const zMatches = (item, move) =>
  Boolean(item?.zType) &&
  move.category !== 'status' &&
  move.power > 0 &&
  (item.zFrom ? move.id === item.zFrom : move.type === item.zType)

/** A Z-Move's power from the move it's made from (the games' table). */
export function zPower(power) {
  if (!power) return 100
  if (power <= 55) return 100
  if (power <= 65) return 120
  if (power <= 75) return 140
  if (power <= 85) return 160
  if (power <= 95) return 175
  if (power <= 100) return 180
  if (power <= 110) return 185
  if (power <= 125) return 190
  if (power <= 130) return 195
  return 200
}

/** The Z-Move version of a damaging move: never misses. */
export const zMoveOf = (move) => ({
  ...move,
  id: `z-${move.id}`,
  name: Z_MOVES[move.type] ?? 'Z-Move',
  power: zPower(move.power),
  accuracy: null,
  priority: 0,
  statChanges: [],
  drain: 0,
  minHits: null,
  maxHits: null,
  zMove: true,
})

/** The Z-Move a held Z-Crystal makes of a move: an exclusive crystal's signature move, or the type's Z-Move. */
export const zMoveFor = (item, move) => (item?.zFrom && item.zMove ? { ...zMoveOf(move), ...item.zMove } : zMoveOf(move))

// ---------- Mega Evolution ----------

// [stone, name, species, Mega form's Pokémon id, species name] (from PokéAPI's items and pokemon tables)
export const MEGA_STONES = [
  ['venusaurite', 'Venusaurite', 3, 10033, 'Venusaur'],
  ['charizardite-x', 'Charizardite X', 6, 10034, 'Charizard'],
  ['charizardite-y', 'Charizardite Y', 6, 10035, 'Charizard'],
  ['blastoisinite', 'Blastoisinite', 9, 10036, 'Blastoise'],
  ['alakazite', 'Alakazite', 65, 10037, 'Alakazam'],
  ['gengarite', 'Gengarite', 94, 10038, 'Gengar'],
  ['kangaskhanite', 'Kangaskhanite', 115, 10039, 'Kangaskhan'],
  ['pinsirite', 'Pinsirite', 127, 10040, 'Pinsir'],
  ['gyaradosite', 'Gyaradosite', 130, 10041, 'Gyarados'],
  ['aerodactylite', 'Aerodactylite', 142, 10042, 'Aerodactyl'],
  ['mewtwonite-x', 'Mewtwonite X', 150, 10043, 'Mewtwo'],
  ['mewtwonite-y', 'Mewtwonite Y', 150, 10044, 'Mewtwo'],
  ['ampharosite', 'Ampharosite', 181, 10045, 'Ampharos'],
  ['scizorite', 'Scizorite', 212, 10046, 'Scizor'],
  ['heracronite', 'Heracronite', 214, 10047, 'Heracross'],
  ['houndoominite', 'Houndoominite', 229, 10048, 'Houndoom'],
  ['tyranitarite', 'Tyranitarite', 248, 10049, 'Tyranitar'],
  ['blazikenite', 'Blazikenite', 257, 10050, 'Blaziken'],
  ['gardevoirite', 'Gardevoirite', 282, 10051, 'Gardevoir'],
  ['mawilite', 'Mawilite', 303, 10052, 'Mawile'],
  ['aggronite', 'Aggronite', 306, 10053, 'Aggron'],
  ['medichamite', 'Medichamite', 308, 10054, 'Medicham'],
  ['manectite', 'Manectite', 310, 10055, 'Manectric'],
  ['banettite', 'Banettite', 354, 10056, 'Banette'],
  ['absolite', 'Absolite', 359, 10057, 'Absol'],
  ['garchompite', 'Garchompite', 445, 10058, 'Garchomp'],
  ['lucarionite', 'Lucarionite', 448, 10059, 'Lucario'],
  ['abomasite', 'Abomasite', 460, 10060, 'Abomasnow'],
  ['latiasite', 'Latiasite', 380, 10062, 'Latias'],
  ['latiosite', 'Latiosite', 381, 10063, 'Latios'],
  ['swampertite', 'Swampertite', 260, 10064, 'Swampert'],
  ['sceptilite', 'Sceptilite', 254, 10065, 'Sceptile'],
  ['sablenite', 'Sablenite', 302, 10066, 'Sableye'],
  ['altarianite', 'Altarianite', 334, 10067, 'Altaria'],
  ['galladite', 'Galladite', 475, 10068, 'Gallade'],
  ['audinite', 'Audinite', 531, 10069, 'Audino'],
  ['sharpedonite', 'Sharpedonite', 319, 10070, 'Sharpedo'],
  ['slowbronite', 'Slowbronite', 80, 10071, 'Slowbro'],
  ['steelixite', 'Steelixite', 208, 10072, 'Steelix'],
  ['pidgeotite', 'Pidgeotite', 18, 10073, 'Pidgeot'],
  ['glalitite', 'Glalitite', 362, 10074, 'Glalie'],
  ['diancite', 'Diancite', 719, 10075, 'Diancie'],
  ['metagrossite', 'Metagrossite', 376, 10076, 'Metagross'],
  ['cameruptite', 'Cameruptite', 323, 10087, 'Camerupt'],
  ['lopunnite', 'Lopunnite', 428, 10088, 'Lopunny'],
  ['salamencite', 'Salamencite', 373, 10089, 'Salamence'],
  ['beedrillite', 'Beedrillite', 15, 10090, 'Beedrill'],
  ['clefablite', 'Clefablite', 36, 10278, 'Clefable'],
  ['victreebelite', 'Victreebelite', 71, 10279, 'Victreebel'],
  ['starminite', 'Starminite', 121, 10280, 'Starmie'],
  ['dragoninite', 'Dragoninite', 149, 10281, 'Dragonite'],
  ['meganiumite', 'Meganiumite', 154, 10282, 'Meganium'],
  ['feraligite', 'Feraligite', 160, 10283, 'Feraligatr'],
  ['skarmorite', 'Skarmorite', 227, 10284, 'Skarmory'],
  ['froslassite', 'Froslassite', 478, 10285, 'Froslass'],
  ['emboarite', 'Emboarite', 500, 10286, 'Emboar'],
  ['excadrite', 'Excadrite', 530, 10287, 'Excadrill'],
  ['scolipite', 'Scolipite', 545, 10288, 'Scolipede'],
  ['scraftinite', 'Scraftinite', 560, 10289, 'Scrafty'],
  ['eelektrossite', 'Eelektrossite', 604, 10290, 'Eelektross'],
  ['chandelurite', 'Chandelurite', 609, 10291, 'Chandelure'],
  ['chesnaughtite', 'Chesnaughtite', 652, 10292, 'Chesnaught'],
  ['delphoxite', 'Delphoxite', 655, 10293, 'Delphox'],
  ['greninjite', 'Greninjite', 658, 10294, 'Greninja'],
  ['pyroarite', 'Pyroarite', 668, 10295, 'Pyroar'],
  ['floettite', 'Floettite', 670, 10296, 'Floette'],
  ['malamarite', 'Malamarite', 687, 10297, 'Malamar'],
  ['barbaracite', 'Barbaracite', 689, 10298, 'Barbaracle'],
  ['dragalgite', 'Dragalgite', 691, 10299, 'Dragalge'],
  ['hawluchanite', 'Hawluchanite', 701, 10300, 'Hawlucha'],
  ['zygardite', 'Zygardite', 718, 10301, 'Zygarde'],
  ['drampanite', 'Drampanite', 780, 10302, 'Drampa'],
  ['falinksite', 'Falinksite', 870, 10303, 'Falinks'],
  ['raichunite-x', 'Raichunite X', 26, 10304, 'Raichu'],
  ['raichunite-y', 'Raichunite Y', 26, 10305, 'Raichu'],
  ['chimechite', 'Chimechite', 358, 10306, 'Chimecho'],
  ['absolite-z', 'Absolite Z', 359, 10307, 'Absol'],
  ['staraptite', 'Staraptite', 398, 10308, 'Staraptor'],
  ['garchompite-z', 'Garchompite Z', 445, 10309, 'Garchomp'],
  ['lucarionite-z', 'Lucarionite Z', 448, 10310, 'Lucario'],
  ['heatranite', 'Heatranite', 485, 10311, 'Heatran'],
  ['darkranite', 'Darkranite', 491, 10312, 'Darkrai'],
  ['golurkite', 'Golurkite', 623, 10313, 'Golurk'],
  ['meowsticite', 'Meowsticite', 678, 10314, 'Meowstic'],
  ['crabominite', 'Crabominite', 740, 10315, 'Crabominable'],
  ['golisopite', 'Golisopite', 768, 10316, 'Golisopod'],
  ['magearnite', 'Magearnite', 801, 10317, 'Magearna'],
  ['zeraorite', 'Zeraorite', 807, 10319, 'Zeraora'],
  ['scovillainite', 'Scovillainite', 952, 10320, 'Scovillain'],
  ['glimmoranite', 'Glimmoranite', 970, 10321, 'Glimmora'],
  ['tatsugirinite', 'Tatsugirinite', 978, 10322, 'Tatsugiri'],
  ['baxcalibrite', 'Baxcalibrite', 998, 10325, 'Baxcalibur'],
]
export const MEGA_FORM_IDS = new Set(MEGA_STONES.map((m) => m[3]))
const variantOf = (name) => name.match(/ ([XYZ])$/)?.[1] ?? null
// Mega Stones not sold in the Poké Mart: Legendary and Mythical Pokémon's (Mewtwo, Latias,
// Latios, Diancie, Zygarde, Heatran, Darkrai, Magearna, Zeraora) and Floette's (only its
// Eternal Flower form Mega Evolves): only gifts.
const LEGENDARY_MEGA_SPECIES = new Set([150, 380, 381, 485, 491, 670, 718, 719, 801, 807])

/** Can this Pokémon ({ id, form }) Mega Evolve with this item? (its own stone; not a regional form) */
export const megaFits = (item, p) =>
  item?.kind === 'mega' &&
  (item.species === ZYGARDE
    ? // Zygarde: only with the Power Construct ability (any of its Formes) — Aura Break can't
      p?.id === ZYGARDE && p.ability === 'power-construct'
    : (item.species === p?.id && (p.form ?? null) === (item.form ?? null)) || (isExperimentchu(p) && item.species === 26))
export const ZYGARDE = 718

export const MEGA_ITEMS = Object.fromEntries(
  MEGA_STONES.map(([id, name, species, form, speciesName]) => [
    id,
    {
      name,
      price: 8000,
      kind: 'mega',
      species,
      megaForm: form,
      // the form that can use it (Floettite: only Eternal Flower Floette), or null
      form: species === 670 ? 10061 : null,
      notSold: LEGENDARY_MEGA_SPECIES.has(species),
      about: `Held: ${speciesName} can Mega Evolve into Mega ${speciesName}${variantOf(name) ? ` ${variantOf(name)}` : ''}, once per battle.`,
    },
  ]),
)
