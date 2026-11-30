import { readCache, writeCache } from './cache.js'
import { cryUrl } from './cry.js'

const API = 'https://pokeapi.co/api/v2'
const SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon'

export const spriteUrl = (id) => `${SPRITES}/${id}.png`

export const formatNumber = (id) => `#${String(id).padStart(4, '0')}`

export const formatName = (name) =>
  name
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')

async function getJson(url, signal) {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`PokéAPI responded ${response.status}`)
  return response.json()
}

const idFromUrl = (url) => Number(url.split('/').filter(Boolean).pop())

const inEnglish = (entries) => entries.filter((entry) => entry.language.name === 'en')

/**
 * Every species (id + name). Pulled once from PokéAPI, then served from local storage.
 * Returns { items, savedAt, source: 'api' | 'cache' }.
 */
export async function loadDexList({ signal } = {}) {
  const saved = readCache('list')
  if (saved) return { ...saved, source: 'cache' }

  const data = await getJson(`${API}/pokemon-species?limit=2000`, signal)
  const items = data.results
    .map((species) => ({ id: idFromUrl(species.url), name: species.name }))
    .sort((a, b) => a.id - b.id)

  const entry = { savedAt: Date.now(), items }
  writeCache('list', entry)
  return { ...entry, source: 'api' }
}

/** Number of species in the saved list, or null if the list hasn't been pulled yet. */
export function savedDexCount() {
  return readCache('list')?.items.length ?? null
}

/**
 * One Pokémon's entry (types, stats, size, description). Pulled from PokéAPI on first view,
 * trimmed to what the app shows, and saved to local storage.
 * Returns { ...entry, source: 'api' | 'cache' }.
 */
export async function loadPokemon(id, { signal } = {}) {
  const key = `pokemon:${id}`
  const saved = readCache(key)
  if (saved) return { ...saved, source: 'cache' }

  const [pokemon, species] = await Promise.all([
    getJson(`${API}/pokemon/${id}`, signal),
    getJson(`${API}/pokemon-species/${id}`, signal),
  ])

  const flavor = inEnglish(species.flavor_text_entries).at(-1)?.flavor_text ?? ''

  const entry = {
    savedAt: Date.now(),
    id,
    name: inEnglish(species.names)[0]?.name ?? formatName(species.name),
    genus: inEnglish(species.genera)[0]?.genus ?? '',
    types: pokemon.types.map((slot) => slot.type.name),
    heightM: pokemon.height / 10,
    weightKg: pokemon.weight / 10,
    stats: pokemon.stats.map((stat) => ({ name: stat.stat.name, value: stat.base_stat })),
    sprite: pokemon.sprites.front_default ?? spriteUrl(id),
    cry: pokemon.cries?.latest ?? pokemon.cries?.legacy ?? cryUrl(id),
    flavor: flavor.replace(/[\n\f\r­]/g, ' ').replace(/\s+/g, ' ').trim(),
  }

  writeCache(key, entry)
  return { ...entry, source: 'api' }
}
