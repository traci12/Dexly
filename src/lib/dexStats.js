import { GMAX_FORM_IDS } from './gmax.js'
import { MEGA_FORM_IDS } from './held.js'
import { readCache, writeCache } from './cache.js'

// Every species' types, base stats and species facts (generation, evolution stage, legendary /
// mythical) — for the list's type filter and stat sort and the PC adventure — from PokéAPI's own
// data tables (3 small downloads, ≈170 KB) instead of 1025 API calls. Saved in localStorage and
// refreshed monthly.
const CSV = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv'
const KEY = 'dexstats:18'
const MAX_AGE = 30 * 24 * 60 * 60 * 1000
// special forms Dexly needs the types, stats and abilities of: Battle Bond Greninja and
// Ash-Greninja, Partner Pikachu, Eternal Flower Floette, Terapagos's forms, Rapid Strike Urshifu, Low Key Toxtricity, and the
// Gigantamax forms
// (and Zygarde's 10% and Complete Formes, and its Power Construct ones; Dialga's and Palkia's Origin
// Formes and Shaymin's Sky Forme — forms their held items change them into in battle)
const SPECIAL_FORM_IDS = new Set([10158, 10061, 10276, 10277, 10116, 10117, 10191, 10184, 10181, 10120, 10118, 10119, 10245, 10246, 10006, 10007, 10188, 10189, ...GMAX_FORM_IDS])

// PokéAPI type ids → names
const TYPE_IDS = [
  null, 'normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel',
  'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark', 'fairy',
]

/** The stats, in order, as stored per Pokémon. */
export const STAT_KEYS = ['hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed']

const rows = (text) =>
  text
    .split('\n')
    .slice(1)
    .map((line) => line.split(','))
    .filter((cols) => cols.length > 2)

/**
 * { types: { [id]: ['grass', 'poison'] }, stats: { [id]: [hp, atk, def, spa, spd, spe] },
 *   species: { [id]: [generation, stage, legendary 0/1, mythical 0/1, capture rate, evolves 0/1, gender rate] } } for each
 * species (its default form), or null if not saved yet. Stage: 1 = basic, 2 = first evolution,
 * 3 = second. Capture rate: 3 (hardest to catch) … 255 (easiest).
 */
export function savedDexStats() {
  const saved = readCache(KEY)
  return saved?.types && saved?.species && saved?.evolutions && saved?.forms && saved?.abilities ? saved : null
}

// Evolution items Dexly sells (PokéAPI item id → our item id): the stones and other evolution
// items. Held items (Metal Coat, Razor Claw…) aren't in Dexly; Legends: Arceus' Linking Cord
// counts as a trade (Dexly's Link Cable).
const EVOLUTION_ITEMS = {
  80: 'sun-stone',
  81: 'moon-stone',
  82: 'fire-stone',
  83: 'thunder-stone',
  84: 'water-stone',
  85: 'leaf-stone',
  107: 'shiny-stone',
  108: 'dusk-stone',
  109: 'dawn-stone',
  885: 'ice-stone',
  1174: 'sweet-apple',
  1175: 'tart-apple',
  2109: 'syrupy-apple',
  1311: 'cracked-pot',
  2110: 'unremarkable-teacup',
  2232: 'metal-alloy',
  2230: 'black-augurite',
  2231: 'peat-block',
  2045: 'auspicious-armor',
  1677: 'malicious-armor',
  1675: 'scroll-of-darkness', // Kubfu → Urshifu (Single Strike); the Scroll of Waters: see evolution.js
}
const LINKING_CORD = 2160

// How each species evolves, from PokéAPI's pokemon_evolution table:
// { [fromId]: [[toId, identifier, rule], …] } with rule one of
//   { k: 'level', level, time?, friendship?, moveType? }  on a level-up (time: 'day' | 'night';
//                                                         friendship: needs a strong bond;
//                                                         moveType: must know a move of it)
//   { k: 'item', item }                                   using an evolution item
//   { k: 'trade' }                                        using a Link Cable
// Gimmick evolutions (spinning, held items, party members, places, rain, upside down, …) and
// regional forms are left out.
// cols: 0 id, 1 evolved_species_id, 2 trigger (1 level-up, 2 trade, 3 use-item), 3 game, 5 item,
// 6 minimum_level, 7 gender, 8 location, 9 held_item, 10 time_of_day, 11 known_move,
// 12 known_move_type, 13 minimum_happiness, 14 beauty, 15 affection, 16 physical stats,
// 17 party_species, 18 party_type, 19 trade_species, 20 rain, 21 upside down, 22 multiplayer,
// 23 special rock, 24 region, 25 required form, 26 evolved form, 27 used move, 28 move count,
// 29 steps, 30 damage taken, 31 nature
function evolutionTable(csv, from, names) {
  const rules = {}
  const add = (to, rule) => {
    const list = (rules[to] ??= [])
    if (!list.some((r) => JSON.stringify(r) === JSON.stringify(rule))) list.push(rule)
  }
  const on = (v) => Boolean(v) && v !== '0' && v !== 'False'
  for (const c of rows(csv)) {
    const to = Number(c[1])
    if (!from[to] || to > 1025) continue
    // regional forms (Alolan Raichu…) — a species' own default form has an id under 10000
    if (on(c[24]) || Number(c[25]) > 10000 || Number(c[26]) > 10000) continue
    const trigger = Number(c[2])
    if (trigger === 2) add(to, { k: 'trade' })
    else if (trigger === 3) {
      const itemId = Number(c[5])
      if (itemId === LINKING_CORD) add(to, { k: 'trade' })
      else if (EVOLUTION_ITEMS[itemId]) add(to, { k: 'item', item: EVOLUTION_ITEMS[itemId] })
    } else if (trigger === 1) {
      const gimmick = [8, 9, 11, 14, 17, 18, 19, 20, 21, 22, 23, 27, 28, 29, 30, 31].some((i) => on(c[i]))
      const time = c[10]
      if (gimmick || (time && time !== 'day' && time !== 'night')) continue
      const rule = { k: 'level', level: Number(c[6]) || 0 }
      if (time) rule.time = time
      if (Number(c[13]) || Number(c[15])) rule.friendship = true
      if (c[12]) rule.moveType = TYPE_IDS[Number(c[12])]
      if (!rule.level && !rule.friendship && !rule.moveType) continue
      add(to, rule)
    }
  }
  const table = {}
  for (const [to, list] of Object.entries(rules)) {
    const id = Number(to)
    for (const rule of list) (table[from[id]] ??= []).push([id, names[id], rule])
  }
  for (const list of Object.values(table)) list.sort((a, b) => a[0] - b[0])
  return table
}

// Regional forms (Alolan Rattata, Galarian Ponyta, Hisuian Growlithe, Paldean Wooper…), from
// PokéAPI's pokemon table: { [formId]: [speciesId, region] }. Totem and other special forms
// aren't included. cols: id, identifier, species_id, …
const REGIONAL = /^[a-z-]+?-(alola|galar|hisui|paldea)(-standard|-combat-breed|-blaze-breed|-aqua-breed)?$/
function regionalForms(csv) {
  const forms = {}
  for (const [id, identifier, speciesId] of rows(csv)) {
    const match = identifier.match(REGIONAL)
    if (match && !identifier.includes('totem')) forms[Number(id)] = [Number(speciesId), match[1]]
  }
  return forms
}

/** The regional form of species `id` in `region` (a form id), or null. */
export function regionalFormOf(dexStats, id, region) {
  const found = Object.entries(dexStats?.forms ?? {}).filter(([, [species, r]]) => species === id && r === region)
  return found.length ? Number(found[Math.floor(Math.random() * found.length)][0]) : null
}

export const REGION_ADJECTIVE = { alola: 'Alolan', galar: 'Galarian', hisui: 'Hisuian', paldea: 'Paldean' }

let pending = null

export function loadDexStats() {
  const saved = readCache(KEY)
  if (saved?.types && saved?.species && saved?.abilities && Date.now() - saved.at < MAX_AGE) return Promise.resolve(saved)
  pending ??= Promise.all(
    ['pokemon_types', 'pokemon_stats', 'pokemon_species', 'pokemon_evolution', 'pokemon', 'pokemon_abilities', 'abilities'].map((name) =>
      fetch(`${CSV}/${name}.csv`).then((response) => {
        if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`)
        return response.text()
      }),
    ),
  )
    .then(([typesCsv, statsCsv, speciesCsv, evolutionCsv, pokemonCsv, pokemonAbilitiesCsv, abilitiesCsv]) => {
      const forms = regionalForms(pokemonCsv)
      // a species' default form has the species' id (< 10000); regional forms are kept too
      // (and Mega Evolutions' types and stats)
      const wanted = (id) => id < 10000 || Boolean(forms[id]) || MEGA_FORM_IDS.has(id) || SPECIAL_FORM_IDS.has(id)
      const types = {}
      // pokemon_id,type_id,slot — the species' default form has the species' id (≤ 10000)
      for (const [pokemonId, typeId, slot] of rows(typesCsv)) {
        const id = Number(pokemonId)
        const type = TYPE_IDS[Number(typeId)]
        if (!wanted(id) || !type) continue
        ;(types[id] ??= [])[Number(slot) - 1] = type
      }
      const stats = {}
      // pokemon_id,stat_id,base_stat,effort
      for (const [pokemonId, statId, value] of rows(statsCsv)) {
        const id = Number(pokemonId)
        const index = Number(statId) - 1
        if (!wanted(id) || index < 0 || index > 5) continue
        ;(stats[id] ??= [0, 0, 0, 0, 0, 0])[index] = Number(value)
      }
      for (const id of Object.keys(types)) types[id] = types[id].filter(Boolean)
      // id,identifier,generation_id,evolves_from_species_id,…,gender_rate (8),capture_rate (9),…,
      // is_legendary (16), is_mythical (17)
      const from = {}
      const facts = {}
      const names = {}
      for (const cols of rows(speciesCsv)) {
        const id = Number(cols[0])
        names[id] = cols[1]
        from[id] = Number(cols[3]) || null
        // [6]: its gender rate — the chance of being female in eighths (-1: genderless)
        facts[id] = [Number(cols[2]), 1, Number(cols[16]) || 0, Number(cols[17]) || 0, Number(cols[9]) || 45, 0, cols[8] === '' ? -1 : Number(cols[8])]
      }
      const stageOf = (id) => (from[id] ? 1 + stageOf(from[id]) : 1)
      for (const id of Object.keys(facts)) facts[id][1] = stageOf(Number(id))
      // [5]: 1 if it evolves into something (0: fully evolved, or never evolves)
      for (const id of Object.keys(facts)) facts[id][5] = 0
      for (const [to, f] of Object.entries(from)) if (f && facts[f] && Number(to) <= 1025) facts[f][5] = 1
      // abilities: [slot 1, slot 2 (or null), hidden ability (or null)], as PokéAPI names
      const abilityNames = {}
      for (const [abilityId, identifier] of rows(abilitiesCsv)) abilityNames[abilityId] = identifier
      const abilities = {}
      // pokemon_id,ability_id,is_hidden,slot
      for (const [pokemonId, abilityId, , slot] of rows(pokemonAbilitiesCsv)) {
        const id = Number(pokemonId)
        const name = abilityNames[abilityId]
        if (!wanted(id) || !name) continue
        ;(abilities[id] ??= [null, null, null])[Math.min(3, Number(slot)) - 1] = name
      }
      const data = { at: Date.now(), types, stats, species: facts, evolutions: evolutionTable(evolutionCsv, from, names), forms, abilities }
      writeCache(KEY, data)
      return data
    })
    .catch((error) => {
      pending = null
      if (saved?.types && saved?.species) return saved // keep using the old copy
      throw error
    })
  return pending
}
