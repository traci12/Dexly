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

const REGION_ADJECTIVES = {
  alola: 'Alolan',
  galar: 'Galarian',
  hisui: 'Hisuian',
  paldea: 'Paldean',
}

// Sort order for the form chips.
const KIND_ORDER = { original: 0, regional: 1, other: 2, mega: 3, gmax: 4 }

/**
 * Human label + kind for a variety, from its name (e.g. "charizard-mega-x" → "Mega X",
 * "urshifu-rapid-strike-gmax" → "Gigantamax (Rapid Strike)", "tauros-paldea-combat-breed" →
 * "Paldean (Combat Breed)", "pumpkaboo-small" → "Small", "rotom-heat" → "Heat").
 */
function describeVariety(varietyName, speciesName, isDefault) {
  const rest = varietyName.startsWith(`${speciesName}-`)
    ? varietyName.slice(speciesName.length + 1)
    : varietyName === speciesName
      ? ''
      : varietyName
  if (!rest) return { label: 'Original', kind: 'original' }

  const parts = rest.split('-')
  let region = ''
  let kind = isDefault ? 'original' : 'other'
  if (REGION_ADJECTIVES[parts[0]]) {
    region = REGION_ADJECTIVES[parts.shift()]
    kind = 'regional'
  }
  if (parts.includes('gmax')) {
    parts.splice(parts.indexOf('gmax'), 1)
    kind = 'gmax'
  } else if (parts[0] === 'mega' || parts[0] === 'primal') {
    kind = 'mega'
  }

  const detail = parts.length ? formatName(parts.join('-')) : ''
  if (kind === 'mega') return { label: detail, kind } // "Mega", "Mega X", "Primal"
  const head = [region, kind === 'gmax' ? 'Gigantamax' : ''].filter(Boolean).join(' ')
  const label = head && detail ? `${head} (${detail})` : head || detail
  return { label, kind }
}

// One form of a Pokémon, trimmed to what the app shows. When the form has a cosmetic female
// look, both genders use PokéAPI's HOME renders so they match; otherwise official artwork.
function toForm(pokemon, { label, kind }, fallbackCry) {
  const sprites = pokemon.sprites
  const home = sprites.other?.home ?? {}
  const official = sprites.other?.['official-artwork']?.front_default
  const female = home.front_female ?? null
  return {
    key: pokemon.name,
    label,
    kind,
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
    // Some forms have no cry of their own in PokéAPI; they use the original form's cry.
    cry: pokemon.cries?.latest ?? pokemon.cries?.legacy ?? fallbackCry ?? cryUrl(pokemon.id),
  }
}

/**
 * One Pokémon's entry: description and gender ratio, plus every form PokéAPI lists for the
 * species (original, regional, Mega/Primal, Gigantamax, sizes and other forms such as Rotom's
 * appliances), each with its artwork, types, stats, size and cry. Where the female is its own
 * form in PokéAPI (e.g. Meowstic, Indeedee), it's attached as `female` with its own cry.
 * Pulled on first view, trimmed, and saved to local storage.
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

  const defaultCry = pokemon.cries?.latest ?? pokemon.cries?.legacy ?? cryUrl(id)
  const others = (species.varieties ?? []).filter((variety) => !variety.is_default)
  const otherPokemon = await Promise.all(
    others.map((variety) => getJson(variety.pokemon.url, signal)),
  )

  const original = toForm(pokemon, describeVariety(pokemon.name, species.name, true), defaultCry)
  const forms = [original]
  for (const other of otherPokemon) {
    // "<species>-female" is the female of the original form, not a separate form.
    if (other.name.endsWith('-female')) {
      original.female = toForm(other, { label: original.label, kind: 'original' }, defaultCry)
      continue
    }
    forms.push(toForm(other, describeVariety(other.name, species.name, false), defaultCry))
  }
  forms.sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind])
  // A lone form doesn't need a label.
  if (forms.length === 1) forms[0].label = null

  const flavor = inEnglish(species.flavor_text_entries).at(-1)?.flavor_text ?? ''

  const entry = {
    savedAt: Date.now(),
    id,
    name: inEnglish(species.names)[0]?.name ?? formatName(species.name),
    genus: inEnglish(species.genera)[0]?.genus ?? '',
    gen: species.generation ? idFromUrl(species.generation.url) : null,
    // -1 = genderless, otherwise chance of being female in eighths
    genderRate: species.gender_rate ?? -1,
    forms,
    flavor: flavor.replace(/[\n\f\r\u00ad]/g, ' ').replace(/\s+/g, ' ').trim(),
  }

  writeCache(key, entry)
  return { ...entry, source: 'api' }
}
