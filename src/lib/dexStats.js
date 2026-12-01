import { readCache, writeCache } from './cache.js'

// Every species' types, base stats and species facts (generation, evolution stage, legendary /
// mythical) — for the list's type filter and stat sort and the PC adventure — from PokéAPI's own
// data tables (3 small downloads, ≈170 KB) instead of 1025 API calls. Saved in localStorage and
// refreshed monthly.
const CSV = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv'
const KEY = 'dexstats:4'
const MAX_AGE = 30 * 24 * 60 * 60 * 1000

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
 *   species: { [id]: [generation, stage, legendary 0/1, mythical 0/1, capture rate] } } for each
 * species (its default form), or null if not saved yet. Stage: 1 = basic, 2 = first evolution,
 * 3 = second. Capture rate: 3 (hardest to catch) … 255 (easiest).
 */
export function savedDexStats() {
  const saved = readCache(KEY)
  return saved?.types && saved?.species && saved?.evolutions ? saved : null
}

// How each species evolves, from PokéAPI's pokemon_evolution table:
// { [fromId]: [[toId, identifier, minimum level (0 if none), kind]] } where kind is 'level'
// (at a level), 'friendship' (a strong bond) or 'other' (a stone, a trade… — see evolution.js).
// cols: id, evolved_species_id, evolution_trigger_id, …, minimum_level (6), …, minimum_happiness (13)
function evolutionTable(csv, from, names) {
  const rules = {}
  for (const cols of rows(csv)) {
    const to = Number(cols[1])
    if (!from[to] || to > 1025) continue
    const level = Number(cols[6]) || 0
    const kind = level ? 'level' : Number(cols[13]) ? 'friendship' : 'other'
    const rule = (rules[to] ??= { level: 0, kind: 'other' })
    // a species can have several rows (one per game): the simplest one wins
    if (kind === 'level' && (rule.kind !== 'level' || level < rule.level)) Object.assign(rule, { level, kind })
    else if (kind === 'friendship' && rule.kind === 'other') rule.kind = 'friendship'
  }
  const table = {}
  for (const [to, rule] of Object.entries(rules)) {
    const id = Number(to)
    ;(table[from[id]] ??= []).push([id, names[id], rule.level, rule.kind])
  }
  for (const list of Object.values(table)) list.sort((a, b) => a[0] - b[0])
  return table
}

let pending = null

export function loadDexStats() {
  const saved = readCache(KEY)
  if (saved?.types && saved?.species && Date.now() - saved.at < MAX_AGE) return Promise.resolve(saved)
  pending ??= Promise.all(
    ['pokemon_types', 'pokemon_stats', 'pokemon_species', 'pokemon_evolution'].map((name) =>
      fetch(`${CSV}/${name}.csv`).then((response) => {
        if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`)
        return response.text()
      }),
    ),
  )
    .then(([typesCsv, statsCsv, speciesCsv, evolutionCsv]) => {
      const types = {}
      // pokemon_id,type_id,slot — the species' default form has the species' id (≤ 10000)
      for (const [pokemonId, typeId, slot] of rows(typesCsv)) {
        const id = Number(pokemonId)
        const type = TYPE_IDS[Number(typeId)]
        if (id >= 10000 || !type) continue
        ;(types[id] ??= [])[Number(slot) - 1] = type
      }
      const stats = {}
      // pokemon_id,stat_id,base_stat,effort
      for (const [pokemonId, statId, value] of rows(statsCsv)) {
        const id = Number(pokemonId)
        const index = Number(statId) - 1
        if (id >= 10000 || index < 0 || index > 5) continue
        ;(stats[id] ??= [0, 0, 0, 0, 0, 0])[index] = Number(value)
      }
      for (const id of Object.keys(types)) types[id] = types[id].filter(Boolean)
      // id,identifier,generation_id,evolves_from_species_id,…,capture_rate (9),…,is_legendary (16),
      // is_mythical (17)
      const from = {}
      const facts = {}
      const names = {}
      for (const cols of rows(speciesCsv)) {
        const id = Number(cols[0])
        names[id] = cols[1]
        from[id] = Number(cols[3]) || null
        facts[id] = [Number(cols[2]), 1, Number(cols[16]) || 0, Number(cols[17]) || 0, Number(cols[9]) || 45]
      }
      const stageOf = (id) => (from[id] ? 1 + stageOf(from[id]) : 1)
      for (const id of Object.keys(facts)) facts[id][1] = stageOf(Number(id))
      const data = { at: Date.now(), types, stats, species: facts, evolutions: evolutionTable(evolutionCsv, from, names) }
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
