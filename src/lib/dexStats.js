import { readCache, writeCache } from './cache.js'

// Every species' types and base stats for the list's type filter and stat sort, from PokéAPI's
// own data tables (2 small downloads, ≈110 KB) instead of 1025 API calls. Saved in
// localStorage and refreshed monthly.
const CSV = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv'
const KEY = 'dexstats'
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
 * { types: { [id]: ['grass', 'poison'] }, stats: { [id]: [hp, atk, def, spa, spd, spe] } } for
 * each species (its default form), or null if not saved yet.
 */
export function savedDexStats() {
  const saved = readCache(KEY)
  return saved?.types ? saved : null
}

let pending = null

export function loadDexStats() {
  const saved = readCache(KEY)
  if (saved?.types && Date.now() - saved.at < MAX_AGE) return Promise.resolve(saved)
  pending ??= Promise.all(
    ['pokemon_types', 'pokemon_stats'].map((name) =>
      fetch(`${CSV}/${name}.csv`).then((response) => {
        if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`)
        return response.text()
      }),
    ),
  )
    .then(([typesCsv, statsCsv]) => {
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
      const data = { at: Date.now(), types, stats }
      writeCache(KEY, data)
      return data
    })
    .catch((error) => {
      pending = null
      if (saved?.types) return saved // keep using the old copy
      throw error
    })
  return pending
}
