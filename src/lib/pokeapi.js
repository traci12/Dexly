import { readCache, writeCache } from './cache.js'
import { cryUrl } from './cry.js'

const API = 'https://pokeapi.co/api/v2'
const SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon'

export const spriteUrl = (id) => `${SPRITES}/${id}.png`
export const artworkUrl = (id) => `${SPRITES}/other/official-artwork/${id}.png`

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
 * Every species with its generation, plus the list of generations.
 * Built from PokéAPI's /generation endpoints once, then served from local storage.
 * Returns { items: [{ id, name, gen }], generations: [{ id, label, region }], savedAt, source }.
 */
export async function loadDexList({ signal } = {}) {
  const saved = readCache('list')
  if (saved) return { ...saved, source: 'cache' }

  const index = await getJson(`${API}/generation?limit=100`, signal)
  const details = await Promise.all(index.results.map((gen) => getJson(gen.url, signal)))

  const generations = details
    .map((gen) => ({
      id: gen.id,
      label: gen.name.replace('generation-', '').toUpperCase(),
      region: gen.main_region ? formatName(gen.main_region.name) : '',
    }))
    .sort((a, b) => a.id - b.id)

  const items = details
    .flatMap((gen) =>
      gen.pokemon_species.map((species) => ({
        id: idFromUrl(species.url),
        name: species.name,
        gen: gen.id,
      })),
    )
    .sort((a, b) => a.id - b.id)

  const entry = { savedAt: Date.now(), items, generations }
  writeCache('list', entry)
  return { ...entry, source: 'api' }
}

/** The saved list (or null if it hasn't been pulled yet). */
export function savedDexList() {
  return readCache('list')
}

// Regional variants are the extra varieties named <species>-<region>[-<detail>].
const REGION_ADJECTIVES = {
  alola: 'Alolan',
  galar: 'Galarian',
  hisui: 'Hisuian',
  paldea: 'Paldean',
}

function regionalLabel(varietyName, speciesName) {
  if (!varietyName.startsWith(`${speciesName}-`)) return null
  const [region, ...detail] = varietyName.slice(speciesName.length + 1).split('-')
  const adjective = REGION_ADJECTIVES[region]
  if (!adjective) return null
  return detail.length ? `${adjective} (${formatName(detail.join('-'))})` : adjective
}

// One form of a Pokémon (the original or a regional variant), trimmed to what the app shows.
// When the form has a different female look, both genders use PokéAPI's HOME renders so they
// match; otherwise the official artwork is used.
function toForm(pokemon, label) {
  const sprites = pokemon.sprites
  const home = sprites.other?.home ?? {}
  const official = sprites.other?.['official-artwork']?.front_default
  const female = home.front_female ?? null
  return {
    key: pokemon.name,
    label,
    types: pokemon.types.map((slot) => slot.type.name),
    heightM: pokemon.height / 10,
    weightKg: pokemon.weight / 10,
    stats: pokemon.stats.map((stat) => ({ name: stat.stat.name, value: stat.base_stat })),
    art: {
      male: female
        ? (home.front_default ?? official)
        : (official ?? home.front_default ?? sprites.front_default ?? artworkUrl(pokemon.id)),
      female,
    },
    cry: pokemon.cries?.latest ?? pokemon.cries?.legacy ?? cryUrl(pokemon.id),
  }
}

/**
 * One Pokémon's entry: description and gender ratio, plus each form (original and regional
 * variants) with its artwork (incl. female look), types, stats, size and cry. Pulled from
 * PokéAPI on first view, trimmed, and saved to local storage.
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

  const regional = (species.varieties ?? [])
    .filter((variety) => !variety.is_default)
    .map((variety) => ({ variety, label: regionalLabel(variety.pokemon.name, species.name) }))
    .filter(({ label }) => label)

  const regionalForms = await Promise.all(
    regional.map(async ({ variety, label }) =>
      toForm(await getJson(variety.pokemon.url, signal), label),
    ),
  )

  const flavor = inEnglish(species.flavor_text_entries).at(-1)?.flavor_text ?? ''

  const entry = {
    savedAt: Date.now(),
    id,
    name: inEnglish(species.names)[0]?.name ?? formatName(species.name),
    genus: inEnglish(species.genera)[0]?.genus ?? '',
    gen: species.generation ? idFromUrl(species.generation.url) : null,
    // -1 = genderless, otherwise chance of being female in eighths
    genderRate: species.gender_rate ?? -1,
    forms: [toForm(pokemon, regionalForms.length ? 'Original' : null), ...regionalForms],
    flavor: flavor.replace(/[\n\f\r\u00ad]/g, ' ').replace(/\s+/g, ' ').trim(),
  }

  writeCache(key, entry)
  return { ...entry, source: 'api' }
}
