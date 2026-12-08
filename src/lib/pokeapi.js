import { readCache, writeCache } from './cache.js'
import { cryUrl } from './cry.js'
import { storeGet, storeSet } from './store.js'

const API = 'https://pokeapi.co/api/v2'
export const SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon'

export const spriteUrl = (id) => `${SPRITES}/${id}.png`
export const artworkUrl = (id) => `${SPRITES}/other/official-artwork/${id}.png`

// PokéAPI has no animated (Showdown) sprites — front or back — for these: Iron Treads, Iron Bundle,
// Iron Hands, Iron Jugulis, Iron Moth, Iron Thorns, Iron Valiant, Miraidon, Iron Leaves, Ogerpon,
// Iron Boulder, Iron Crown, Terapagos, Pecharunt, and some of their forms (Ogerpon's masks,
// Terapagos's Terastal and Stellar forms, Koraidon's and Miraidon's build modes…). They use their
// still pixel sprites instead (front, back and shiny all exist), so nothing shows up blank.
export const NO_ANIMATED = new Set([
  990, 991, 992, 993, 994, 995, 1006, 1008, 1010, 1017, 1022, 1023, 1024, 1025, 10257, 10264, 10265, 10266, 10267,
  10268, 10269, 10270, 10271, 10273, 10274, 10275, 10276, 10277, 10287, 10288, 10289, 10290, 10301,
])
// (Koraidon's and Miraidon's build modes have no pixel sprite at all: their base form's)
const STILL_FALLBACK = { 10264: 1007, 10265: 1007, 10266: 1007, 10267: 1007, 10268: 1008, 10269: 1008, 10270: 1008, 10271: 1008 }

/**
 * A battle-style sprite of Pokémon `id` (a species or form id, or a style like '493-fire'): its
 * animated Showdown GIF (`back`: from behind) — or, where PokéAPI has none, its still pixel sprite.
 */
export function battleSprite(id, { shiny = false, back = false } = {}) {
  const shine = shiny ? 'shiny/' : ''
  if (NO_ANIMATED.has(Number(id))) {
    const still = STILL_FALLBACK[id] ?? id
    return `${SPRITES}/${back ? 'back/' : ''}${shine}${still}.png`
  }
  return `${SPRITES}/other/showdown/${back ? 'back/' : ''}${shine}${id}.gif`
}

/**
 * Picture candidates for the current display options. Each still image gets its variants, tried
 * in order of preference:
 *   shiny + animated → shiny GIF, shiny still, normal GIF, normal still
 *   shiny            → shiny still, normal still
 *   animated         → normal GIF, normal still
 * e.g. ".../official-artwork/666-polar.png" → ".../official-artwork/shiny/666-polar.png",
 * ".../home/female/25.png" → ".../showdown/shiny/female/25.gif". Missing files fall through.
 * A style's own pictures (before `fallbackFrom`) are all tried before the base form's, so a
 * style never shows the wrong pattern; `fallbackFrom` is moved to match the new list.
 */
export function imageVariants(candidates, fallbackFrom = null, { animated = false, shiny = false } = {}) {
  const parse = (url) => {
    const m = url.match(/\/other\/(official-artwork|home)\/((?:female\/)?[\w-]+)\.png$/)
    return m ? { kind: m[1], file: m[2] } : null
  }
  const variant = (url, { gif, shine }) => {
    const p = parse(url)
    if (!p) return gif || shine ? null : url
    const shinyPart = shine ? 'shiny/' : ''
    if (gif) return NO_ANIMATED.has(Number(p.file)) ? null : `${SPRITES}/other/showdown/${shinyPart}${p.file}.gif`
    return `${SPRITES}/other/${p.kind}/${shinyPart}${p.file}.png`
  }
  const layers = [
    ...(shiny && animated ? [{ gif: true, shine: true }] : []),
    ...(shiny ? [{ gif: false, shine: true }] : []),
    ...(animated ? [{ gif: true, shine: false }] : []),
    { gif: false, shine: false },
  ]
  const groups =
    fallbackFrom !== null && fallbackFrom > 0
      ? [candidates.slice(0, fallbackFrom), candidates.slice(fallbackFrom)]
      : [candidates]
  const art = []
  let moved = null
  groups.forEach((group, g) => {
    if (g === 1) moved = art.length
    for (const layer of layers) {
      for (const url of group) {
        const src = variant(url, layer)
        if (src && !art.includes(src)) art.push(src)
      }
    }
  })
  return { art, fallbackFrom: fallbackFrom === null ? null : (moved ?? fallbackFrom) }
}

export const formatNumber = (id) => `#${String(id).padStart(4, '0')}`

export const formatName = (name) =>
  name
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')

// At most a few PokéAPI requests in flight at once (moves can mean dozens of lookups).
function createLimiter(max) {
  let active = 0
  const queue = []
  const next = () => {
    if (active >= max || queue.length === 0) return
    active++
    const { task, resolve, reject } = queue.shift()
    task()
      .then(resolve, reject)
      .finally(() => {
        active--
        next()
      })
  }
  return (task) =>
    new Promise((resolve, reject) => {
      queue.push({ task, resolve, reject })
      next()
    })
}

const limit = createLimiter(6)

async function getJson(url, signal) {
  return limit(async () => {
    const response = await fetch(url, { signal })
    if (!response.ok) throw new Error(`PokéAPI responded ${response.status}`)
    return response.json()
  })
}

// Read from IndexedDB, or load from PokéAPI and save. Adds source: 'cache' | 'api'.
async function cached(key, load) {
  const saved = await storeGet(key)
  if (saved) return { ...saved, source: 'cache' }
  const value = await load()
  await storeSet(key, value)
  return { ...value, source: 'api' }
}

const idFromUrl = (url) => Number(url.split('/').filter(Boolean).pop())

const inEnglish = (entries) => entries.filter((entry) => entry.language.name === 'en')

/**
 * Every species with its generation, plus the list of generations.
 * Built from PokéAPI's /generation endpoints once, then served from local storage.
 * Returns { items: [{ id, name, gen }], generations: [{ id, label, region }], savedAt, source }.
 */
// Pokémon first found in Hisui (Legends: Arceus). PokéAPI files them under Generation VIII
// with Galar; Dexly lists them as their own "Gen VIII · Hisui" group instead.
export const HISUI_SPECIES = [899, 900, 901, 902, 903, 904, 905]
export const HISUI_GEN = 8.5

function withHisui(entry) {
  if (!entry || entry.generations.some((g) => g.id === HISUI_GEN)) return entry
  const items = entry.items.map((item) => (HISUI_SPECIES.includes(item.id) ? { ...item, gen: HISUI_GEN } : item))
  const generations = [...entry.generations, { id: HISUI_GEN, label: 'VIII', region: 'Hisui' }].sort((a, b) => a.id - b.id)
  return { ...entry, items, generations }
}

export async function loadDexList({ signal } = {}) {
  const saved = readCache('list')
  if (saved) return { ...withHisui(saved), source: 'cache' }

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
  return { ...withHisui(entry), source: 'api' }
}

/** The saved list (or null if it hasn't been pulled yet). */
export function savedDexList() {
  return withHisui(readCache('list'))
}

const REGION_ADJECTIVES = {
  alola: 'Alolan',
  galar: 'Galarian',
  hisui: 'Hisuian',
  paldea: 'Paldean',
}

// Sort order for the form chips. Sizes (Pumpkaboo/Gourgeist) sort small → super.
const KIND_ORDER = { original: 0, size: 0, regional: 1, other: 2, mega: 3, gmax: 4 }
const SIZE_ORDER = { small: 0, average: 1, large: 2, super: 3 }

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
  if (parts.length === 1 && parts[0] in SIZE_ORDER) {
    return { label: formatName(parts[0]), kind: 'size', sizeRank: SIZE_ORDER[parts[0]] }
  }
  let region = ''
  let kind = isDefault ? 'original' : 'other'
  const regionAt = parts.findIndex((p) => REGION_ADJECTIVES[p])
  if (regionAt !== -1) {
    region = REGION_ADJECTIVES[parts.splice(regionAt, 1)[0]] // e.g. raticate-totem-alola
    kind = 'regional'
  }
  if (parts.includes('gmax')) {
    parts.splice(parts.indexOf('gmax'), 1)
    kind = 'gmax'
  } else if (parts.includes('mega') || parts.includes('primal')) {
    // "mega" can come after another word too: meowstic-female-mega, tatsugiri-curly-mega,
    // magearna-original-mega.
    const word = parts.includes('mega') ? 'Mega' : 'Primal'
    parts.splice(parts.indexOf(word.toLowerCase()), 1)
    const letter = parts.filter((p) => /^[xyz]$/.test(p)).map((p) => p.toUpperCase())
    const other = parts.filter((p) => !/^[xyz]$/.test(p))
    const base = [word, ...letter].join(' ') // "Mega", "Mega X", "Primal"
    return { label: other.length ? `${base} (${formatName(other.join('-'))})` : base, kind: 'mega' }
  }

  const detail = parts.length ? formatName(parts.join('-')) : ''
  const head = [region, kind === 'gmax' ? 'Gigantamax' : ''].filter(Boolean).join(' ')
  const label = head && detail ? `${head} (${detail})` : head || detail
  return { label, kind }
}

// Compact move list: which version groups (games) teach each move, how, and at what level.
function compactMoves(pokemon) {
  const versionIds = new Map()
  const list = pokemon.moves.map((entry) => [
    entry.move.name,
    entry.version_group_details.map((detail) => {
      versionIds.set(detail.version_group.name, idFromUrl(detail.version_group.url))
      return [detail.version_group.name, detail.move_learn_method.name, detail.level_learned_at]
    }),
  ])
  const versionGroups = [...versionIds]
    .sort((a, b) => b[1] - a[1])
    .map(([name]) => name)
  return { versionGroups, list }
}

/**
 * Cosmetic styles of a form (PokéAPI "pokemon-form"s: Vivillon patterns, Flabébé colours,
 * Furfrou trims, Alcremie creams, Unown letters, Arceus types, …). Same stats and cry; some
 * change type. `art` is a list of image URLs to try in order, ending with the form's own art.
 */
async function loadStyles(pokemon, baseArt, signal) {
  if (!pokemon.forms || pokemon.forms.length < 2) return []
  const forms = await Promise.all(pokemon.forms.map((form) => getJson(form.url, signal)))
  return forms.map((form) => {
    const name = form.form_name || ''
    // Same quality as everywhere else: official artwork, then HOME render, then the base art.
    const own = form.is_default
      ? []
      : [
          `${SPRITES}/other/official-artwork/${pokemon.id}-${name}.png`,
          `${SPRITES}/other/home/${pokemon.id}-${name}.png`,
        ]
    return {
      key: form.name,
      label: name ? formatName(name) : 'Default',
      isDefault: Boolean(form.is_default),
      types: form.types?.length ? form.types.map((slot) => slot.type.name) : null,
      art: [...own, ...baseArt],
      // From this index on, the list is the base form's art (this style has no picture).
      fallbackFrom: own.length,
    }
  })
}

const unique = (list) => [...new Set(list.filter(Boolean))]

/**
 * One form of a Pokémon, trimmed to what the app shows. Art is a list of high-quality image
 * URLs to try in order (official artwork, then HOME render; never the small pixel sprites).
 * `femaleAllowed` is true only when the species really has gender differences and both
 * genders exist; then, if PokéAPI has a female HOME render, both genders use HOME renders so
 * the pair matches.
 */
function buildForm(pokemon, { label, kind, sizeRank }, { fallbackCry, femaleAllowed }) {
  const sprites = pokemon.sprites
  const home = sprites.other?.home ?? {}
  const official = sprites.other?.['official-artwork']?.front_default
  const female = femaleAllowed ? (home.front_female ?? null) : null
  const male = unique(
    female
      ? [home.front_default, official, artworkUrl(pokemon.id)]
      : [official, artworkUrl(pokemon.id), home.front_default],
  )
  return {
    key: pokemon.name,
    label,
    kind,
    sizeRank: sizeRank ?? null,
    types: pokemon.types.map((slot) => slot.type.name),
    heightM: pokemon.height / 10,
    weightKg: pokemon.weight / 10,
    stats: pokemon.stats.map((stat) => ({ name: stat.stat.name, value: stat.base_stat })),
    // Ability names (descriptions load separately, see loadAbility)
    abilities: (pokemon.abilities ?? [])
      .slice()
      .sort((a, b) => a.slot - b.slot)
      .map((a) => ({ name: a.ability.name, hidden: Boolean(a.is_hidden) })),
    art: { male, female: female ? [female] : null },
    // Some forms have no cry of their own in PokéAPI; they use the original form's cry.
    cry: pokemon.cries?.latest ?? pokemon.cries?.legacy ?? fallbackCry ?? cryUrl(pokemon.id),
    moves: compactMoves(pokemon),
    styles: [], // filled in by withStyles() — needs extra requests
  }
}

async function withStyles(form, pokemon, signal) {
  return { ...form, styles: await loadStyles(pokemon, form.art.male, signal) }
}

const toForm = async (pokemon, desc, ctx) => withStyles(buildForm(pokemon, desc, ctx), pokemon, ctx.signal)

const ENTRY_VERSION = 8

/**
 * One Pokémon's entry: description, gender ratio, evolution chain link, and every form
 * PokéAPI lists for the species (original, regional, Mega/Primal, Gigantamax, sizes, Rotom's
 * appliances, …) with artwork, styles, types, stats, size, cry and moves. Where the female is
 * its own form in PokéAPI (e.g. Meowstic), it's attached as `female`.
 *
 * Loads in two steps so the page appears fast: `onPartial` gets the basics (2 requests) with
 * `partial: true`, then the full entry (other forms + styles) is returned and saved to IndexedDB.
 * Saved entries come straight back without any requests.
 */
export async function loadPokemon(id, { signal, onPartial } = {}) {
  const key = `pokemon:${ENTRY_VERSION}:${id}`
  const saved = await storeGet(key)
  if (saved) return { ...saved, source: 'cache' }

  // Step 1 — the basics.
  const [pokemon, species] = await Promise.all([
    getJson(`${API}/pokemon/${id}`, signal),
    getJson(`${API}/pokemon-species/${id}`, signal),
  ])

  const defaultCry = pokemon.cries?.latest ?? pokemon.cries?.legacy ?? cryUrl(id)
  const genderRate = species.gender_rate ?? -1
  // Both genders exist (not genderless, all-male or all-female)…
  const bothGenders = genderRate > 0 && genderRate < 8
  // …and the species is marked as looking different by gender.
  const ctx = {
    fallbackCry: defaultCry,
    femaleAllowed: bothGenders && Boolean(species.has_gender_differences),
    signal,
  }
  const flavor = inEnglish(species.flavor_text_entries).at(-1)?.flavor_text ?? ''
  const basics = {
    id,
    name: inEnglish(species.names)[0]?.name ?? formatName(species.name),
    genus: inEnglish(species.genera)[0]?.genus ?? '',
    gen: species.generation ? idFromUrl(species.generation.url) : null,
    // -1 = genderless, otherwise chance of being female in eighths
    genderRate,
    evolutionChain: species.evolution_chain?.url ?? null,
    flavor: flavor.replace(/[\n\f\r­]/g, ' ').replace(/\s+/g, ' ').trim(),
  }
  const firstForm = buildForm(pokemon, describeVariety(pokemon.name, species.name, true), ctx)
  const others = (species.varieties ?? []).filter((variety) => !variety.is_default)
  const hasMore = others.length > 0 || (pokemon.forms?.length ?? 0) > 1
  if (hasMore) {
    onPartial?.({ ...basics, forms: [{ ...firstForm, label: null }], partial: true, source: 'api' })
  }

  // Step 2 — other forms and cosmetic styles.
  const original = await withStyles(firstForm, pokemon, signal)
  const otherPokemon = await Promise.all(
    others.map((variety) => getJson(variety.pokemon.url, signal)),
  )
  const forms = [original]
  for (const other of otherPokemon) {
    // "<species>-female" is the female of the original form (own art, stats and cry).
    if (other.name.endsWith('-female')) {
      if (bothGenders) {
        original.female = await toForm(other, { label: original.label, kind: original.kind }, ctx)
        // Both are full forms with official artwork; use it for both so the pair matches.
        original.art = { male: unique([artworkUrl(pokemon.id), ...original.art.male]), female: null }
        original.female.art = { male: unique([artworkUrl(other.id), ...original.female.art.male]), female: null }
      }
      continue
    }
    forms.push(await toForm(other, describeVariety(other.name, species.name, false), ctx))
  }
  forms.sort(
    (a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || (a.sizeRank ?? 0) - (b.sizeRank ?? 0),
  )
  // A lone form doesn't need a label.
  if (forms.length === 1) forms[0].label = null

  const entry = { savedAt: Date.now(), ...basics, forms }
  await storeSet(key, entry)
  return { ...entry, source: 'api' }
}

/** Load in the background, ignoring failures (used to prefetch what's likely next). */
export function prefetchPokemon(id) {
  return loadPokemon(id).catch(() => null)
}

export function prefetchEvolution(chainUrl) {
  return chainUrl ? loadEvolution(chainUrl).catch(() => null) : Promise.resolve(null)
}

// ---------- Evolution ----------

const named = (resource) => (resource ? formatName(resource.name) : '')

// One way to evolve, as a short sentence: "Level 16", "Use Thunder Stone",
// "Trade holding Metal Coat", "Level up with high friendship at night", …
function describeMethod(d) {
  const parts = []
  const trigger = d.trigger?.name
  if (trigger === 'level-up') parts.push(d.min_level ? `Level ${d.min_level}` : 'Level up')
  else if (trigger === 'use-item') parts.push(d.item ? `Use ${named(d.item)}` : 'Use an item')
  else if (trigger === 'trade') parts.push('Trade')
  else if (trigger) parts.push(formatName(trigger))

  if (d.held_item) parts.push(`holding ${named(d.held_item)}`)
  if (d.trade_species) parts.push(`for ${named(d.trade_species)}`)
  if (d.min_happiness) parts.push('with high friendship')
  if (d.min_affection) parts.push('with high affection')
  if (d.min_beauty) parts.push('with high beauty')
  if (d.known_move) parts.push(`knowing ${named(d.known_move)}`)
  if (d.known_move_type) parts.push(`knowing a ${named(d.known_move_type)}-type move`)
  if (d.party_species) parts.push(`with ${named(d.party_species)} in the party`)
  if (d.party_type) parts.push(`with a ${named(d.party_type)}-type in the party`)
  if (d.relative_physical_stats === 1) parts.push('(Attack > Defense)')
  if (d.relative_physical_stats === -1) parts.push('(Attack < Defense)')
  if (d.relative_physical_stats === 0) parts.push('(Attack = Defense)')
  if (d.time_of_day === 'day') parts.push('during the day')
  else if (d.time_of_day === 'night') parts.push('at night')
  else if (d.time_of_day) parts.push(`at ${d.time_of_day}`)
  if (d.needs_overworld_rain) parts.push('while raining')
  if (d.turn_upside_down) parts.push('with the device upside down')
  if (d.location) parts.push(`at ${named(d.location)}`)
  if (d.used_move) {
    parts.push(`after using ${named(d.used_move)}${d.min_move_count ? ` ${d.min_move_count} times` : ''}`)
  }
  if (d.min_steps) parts.push(`after walking ${d.min_steps.toLocaleString()} steps`)
  if (d.min_damage_taken) parts.push(`after taking ${d.min_damage_taken}+ damage`)
  if (d.near_special_rock) parts.push('near a special rock')
  if (d.region) parts.push(`in ${named(d.region)}`)
  if (d.gender === 1) parts.push('(female only)')
  if (d.gender === 2) parts.push('(male only)')
  return parts.join(' ')
}

/**
 * The evolution family as form-aware lines, built from PokéAPI's evolution chain.
 *
 * Each evolution step in PokéAPI can name the form that evolves (`required_pokemon_form`,
 * e.g. Hisuian Growlithe), the form it becomes (`evolved_pokemon_form`, e.g. Hisuian Avalugg)
 * and a `region`. So the chart has one line per starting form (Growlithe → Arcanine,
 * Hisuian Growlithe → Hisuian Arcanine) and branches for regional results (Bergmite →
 * Avalugg / Hisuian Avalugg).
 *
 * Node: { id, name, form: { key, label, pokemonId } | null, heightM, methods: [string], children }.
 * Returns { roots: [node, …] }. Saved to IndexedDB, shared by the whole family.
 */
export async function loadEvolution(chainUrl, { signal } = {}) {
  return cached(`chain:3:${idFromUrl(chainUrl)}`, async () => {
    const data = await getJson(chainUrl, signal)

    // Every form mentioned anywhere → fetch once to learn its Pokémon id (for art) and whether
    // it's the species' default form (e.g. "burmy-plant", "lycanroc-midday" are defaults).
    const formResources = new Map()
    const collect = (link) => {
      for (const child of link.evolves_to) {
        for (const d of child.evolution_details ?? []) {
          for (const r of [d.required_pokemon_form, d.evolved_pokemon_form]) {
            if (r) formResources.set(r.name, r)
          }
        }
        collect(child)
      }
    }
    collect(data.chain)
    const formInfo = new Map(
      await Promise.all(
        [...formResources.values()].map(async (resource) => {
          const form = await getJson(resource.url, signal)
          return [
            resource.name,
            {
              pokemonId: idFromUrl(form.pokemon.url),
              isDefault: Boolean(form.is_default),
              formName: form.form_name || '',
            },
          ]
        }),
      ),
    )

    // A form is the species' default when it's the default form of the default variety
    // (whose Pokémon id equals the species id). Returns the resource only for other forms.
    const formOf = (resource, link) => {
      if (!resource) return null
      const info = formInfo.get(resource.name)
      if (!info) return resource.name !== link.species.name ? resource : null
      const isSpeciesDefault = info.isDefault && info.pokemonId === idFromUrl(link.species.url)
      return isSpeciesDefault ? null : resource
    }

    const makeForm = (formName, speciesName) => {
      if (!formName) return null
      const info = formInfo.get(formName)
      const pokemonId = info?.pokemonId ?? null
      // Cosmetic forms (Sandy Burmy…) share the Pokémon id; their art is "<id>-<form>.png".
      const art = unique([
        info && !info.isDefault && info.formName
          ? `${SPRITES}/other/official-artwork/${pokemonId}-${info.formName}.png`
          : null,
        pokemonId ? artworkUrl(pokemonId) : null,
      ])
      return {
        key: formName,
        label: describeVariety(formName, speciesName, false).label,
        pokemonId,
        art,
      }
    }

    const attached = new Set()

    // Build the node for `link` in form `formName` (null = default) and everything it evolves into.
    const build = (link, formName, methods = []) => {
      attached.add(link.species.name)
      const node = {
        id: idFromUrl(link.species.url),
        name: link.species.name,
        form: makeForm(formName, link.species.name),
        methods,
        children: [],
      }
      for (const child of link.evolves_to) {
        const groups = new Map() // resulting form name ('' = default) → methods
        for (const d of child.evolution_details ?? []) {
          const req = formOf(d.required_pokemon_form, link)?.name ?? null
          if (req !== formName) continue
          const out = formOf(d.evolved_pokemon_form, child)?.name ?? ''
          if (!groups.has(out)) groups.set(out, [])
          groups.get(out).push(describeMethod(d))
        }
        if (!child.evolution_details?.length && formName === null) groups.set('', [])
        for (const [out, list] of groups) {
          node.children.push(build(child, out || null, [...new Set(list.filter(Boolean))]))
        }
      }
      return node
    }

    // One line per starting form: the default, plus any form the root's evolutions require.
    const rootForms = [null]
    for (const child of data.chain.evolves_to) {
      for (const d of child.evolution_details ?? []) {
        const req = formOf(d.required_pokemon_form, data.chain)?.name
        if (req && !rootForms.includes(req)) rootForms.push(req)
      }
    }
    const roots = rootForms.map((formName) => build(data.chain, formName))

    // Safety net: a species whose steps matched no form above still gets shown under the
    // default line, so nothing in the family disappears from the chart.
    const rescue = (link, parentNode) => {
      for (const child of link.evolves_to) {
        const childNode = parentNode?.children.find((c) => c.name === child.species.name && !c.form)
        if (!attached.has(child.species.name) && parentNode) {
          const methods = (child.evolution_details ?? []).map((d) => {
            const req = d.required_pokemon_form
            const from = req ? ` (from ${describeVariety(req.name, link.species.name, false).label} form)` : ''
            return describeMethod(d) + from
          })
          parentNode.children.push(build(child, null, [...new Set(methods.filter(Boolean))]))
        } else rescue(child, childNode)
      }
    }
    rescue(data.chain, roots[0])

    // Each member's height (metres), so the chart can draw them true to size.
    const nodes = []
    const walk = (node) => {
      nodes.push(node)
      node.children.forEach(walk)
    }
    roots.forEach(walk)
    const heights = new Map()
    await Promise.all(
      [...new Set(nodes.map((n) => n.form?.pokemonId ?? n.id))].map(async (pokemonId) => {
        try {
          const pokemon = await getJson(`${API}/pokemon/${pokemonId}`, signal)
          heights.set(pokemonId, pokemon.height / 10)
        } catch (error) {
          if (error.name === 'AbortError') throw error
        }
      }),
    )
    for (const node of nodes) node.heightM = heights.get(node.form?.pokemonId ?? node.id) ?? null

    return { roots }
  })
}

// ---------- Moves ----------

/** A move's details (name, type, category, power, accuracy, PP, TM machines per game). Cached. */
export async function loadMove(name) {
  return cached(`move:${name}`, async () => {
    const move = await getJson(`${API}/move/${name}`)
    return {
      name: inEnglish(move.names ?? [])[0]?.name ?? formatName(move.name),
      type: move.type?.name ?? null,
      category: move.damage_class?.name ?? null,
      power: move.power,
      accuracy: move.accuracy,
      pp: move.pp,
      machines: Object.fromEntries(
        (move.machines ?? []).map((m) => [m.version_group.name, m.machine.url]),
      ),
    }
  })
}

/** TM/HM/TR label ("TM25") for a machine URL. Cached. */
export async function loadMachine(url) {
  return cached(`machine:${idFromUrl(url)}`, async () => {
    const machine = await getJson(url)
    const label = machine.item.name.toUpperCase().replace(/^([A-Z]+)0*(\d+)$/, '$1$2')
    return { label }
  })
}

// Friendly names for version groups (games); anything else is title-cased.
const GAME_NAMES = {
  'red-blue': 'Red / Blue',
  'gold-silver': 'Gold / Silver',
  'ruby-sapphire': 'Ruby / Sapphire',
  'firered-leafgreen': 'FireRed / LeafGreen',
  'diamond-pearl': 'Diamond / Pearl',
  'heartgold-soulsilver': 'HeartGold / SoulSilver',
  'black-white': 'Black / White',
  'black-2-white-2': 'Black 2 / White 2',
  'x-y': 'X / Y',
  'omega-ruby-alpha-sapphire': 'Omega Ruby / Alpha Sapphire',
  'sun-moon': 'Sun / Moon',
  'ultra-sun-ultra-moon': 'Ultra Sun / Ultra Moon',
  'lets-go-pikachu-lets-go-eevee': "Let's Go Pikachu / Eevee",
  'sword-shield': 'Sword / Shield',
  'the-isle-of-armor': 'Sword / Shield: Isle of Armor',
  'the-crown-tundra': 'Sword / Shield: Crown Tundra',
  'brilliant-diamond-and-shining-pearl': 'Brilliant Diamond / Shining Pearl',
  'legends-arceus': 'Legends: Arceus',
  'scarlet-violet': 'Scarlet / Violet',
  'the-teal-mask': 'Scarlet / Violet: Teal Mask',
  'the-indigo-disk': 'Scarlet / Violet: Indigo Disk',
  xd: 'XD',
}

export const gameName = (versionGroup) => GAME_NAMES[versionGroup] ?? formatName(versionGroup)

// ---------- Types (battle matchups) ----------

/**
 * A type's damage relations, from PokéAPI's /type: which attacking types hit it ×2 / ×½ / ×0
 * (`from`) and which types its moves hit ×2 / ×½ / ×0 (`to`). Saved to IndexedDB.
 */
export async function loadType(name) {
  return cached(`type:1:${name}`, async () => {
    const type = await getJson(`${API}/type/${name}`)
    const names = (list) => list.map((t) => t.name)
    const r = type.damage_relations
    return {
      name,
      from: { double: names(r.double_damage_from), half: names(r.half_damage_from), none: names(r.no_damage_from) },
      to: { double: names(r.double_damage_to), half: names(r.half_damage_to), none: names(r.no_damage_to) },
    }
  })
}

export const ALL_TYPES = [
  'normal', 'fire', 'water', 'electric', 'grass', 'ice', 'fighting', 'poison', 'ground',
  'flying', 'psychic', 'bug', 'rock', 'ghost', 'dragon', 'dark', 'steel', 'fairy',
]

/**
 * How much each attacking type hurts a Pokémon of these `types` (a list of loadType results):
 * { fire: 2, water: 0.5, ground: 0, … } — multiplied across both types, so ×4 and ×¼ happen.
 */
export function defenseMultipliers(typeData) {
  const result = Object.fromEntries(ALL_TYPES.map((t) => [t, 1]))
  for (const type of typeData) {
    for (const t of type.from.double) if (t in result) result[t] *= 2
    for (const t of type.from.half) if (t in result) result[t] *= 0.5
    for (const t of type.from.none) if (t in result) result[t] *= 0
  }
  return result
}

// ---------- Abilities ----------

/** An ability's English name and short description. Saved to IndexedDB. */
export async function loadAbility(name) {
  return cached(`ability:1:${name}`, async () => {
    const ability = await getJson(`${API}/ability/${name}`)
    const effect = inEnglish(ability.effect_entries ?? [])[0]
    const chance = ability.effect_chance ?? null
    let text = effect?.short_effect ?? ''
    if (chance !== null) text = text.replace(/\$effect_chance/g, String(chance))
    // Newer abilities may have no effect text yet: use the latest game description instead.
    if (!text) text = inEnglish(ability.flavor_text_entries ?? []).at(-1)?.flavor_text ?? ''
    return {
      name: inEnglish(ability.names ?? [])[0]?.name ?? formatName(name),
      text: text.replace(/[\n\f\r]/g, ' ').replace(/\s+/g, ' ').trim(),
    }
  })
}

// ---------- Battle moves ----------

/**
 * A move as battles need it: type, physical/special/status, power, accuracy, PP, priority, and
 * the stat changes it makes (to the user or the target). Saved to IndexedDB.
 */
export async function loadBattleMove(name) {
  return cached(`bmove:2:${name}`, async () => {
    const move = await getJson(`${API}/move/${name}`)
    return {
      id: name,
      name: inEnglish(move.names ?? [])[0]?.name ?? formatName(move.name),
      type: move.type?.name ?? 'normal',
      category: move.damage_class?.name ?? 'physical',
      power: move.power ?? null,
      accuracy: move.accuracy ?? null,
      pp: move.pp ?? 10,
      priority: move.priority ?? 0,
      target: move.target?.name ?? 'selected-pokemon',
      effect: move.meta?.category?.name ?? null, // damage, damage+lower, net-good-stats, heal, …
      statChanges: (move.stat_changes ?? []).map((c) => ({ stat: c.stat.name, change: c.change })),
      statChance: move.meta?.stat_chance ?? 0, // 0 = always
      drain: move.meta?.drain ?? 0, // % of damage dealt: + heals the user, − is recoil
      healing: move.meta?.healing ?? 0, // % of max HP
      critRate: move.meta?.crit_rate ?? 0,
      minHits: move.meta?.min_hits ?? null,
      maxHits: move.meta?.max_hits ?? null,
      // the status condition it causes (paralysis, sleep, freeze, burn, poison, confusion…) and how
      // often (% — 0 means always, for status moves), and its chance to make the target flinch
      ailment: move.meta?.ailment?.name ?? null,
      ailmentChance: move.meta?.ailment_chance ?? 0,
      flinchChance: move.meta?.flinch_chance ?? 0,
    }
  })
}

// Which game's level-up moves to use, best first: the newest main games (older Japanese-only
// releases like Red/Green last; any game not listed comes before those, newest first).
const LEARNSET_GAMES = [
  'scarlet-violet',
  'legends-za',
  'sword-shield',
  'brilliant-diamond-shining-pearl',
  'ultra-sun-ultra-moon',
  'sun-moon',
  'lets-go-pikachu-lets-go-eevee',
  'omega-ruby-alpha-sapphire',
  'x-y',
  'legends-arceus',
]
const gameRank = (vg, i) => {
  const at = LEARNSET_GAMES.indexOf(vg)
  if (at >= 0) return at
  return (vg.endsWith('-japan') ? 2000 : 1000) + i
}

/** Egg moves a Pokémon can know (any game, best first): move names. */
export async function eggMoves(id) {
  const { versionGroups, list } =
    id > 10000
      ? await cached(`formmoves:1:${id}`, async () => compactMoves(await getJson(`${API}/pokemon/${id}`)))
      : (await loadPokemon(id)).forms[0].moves
  const games = versionGroups.map((vg, i) => [vg, gameRank(vg, i)]).sort((a, b) => a[1] - b[1]).map(([vg]) => vg)
  for (const vg of games) {
    const names = list.filter(([, details]) => details.some(([group, method]) => group === vg && method === 'egg')).map(([name]) => name)
    if (names.length) return names
  }
  return []
}

/**
 * The moves a Pokémon learns by levelling up, from the best game that has them (see above):
 * [{ name, level }] (level 1 for moves it starts with or learns on evolving).
 */
export async function learnset(id) {
  // a regional form (an id over 10000) has no species page of its own: just its moves
  const { versionGroups, list } =
    id > 10000
      ? await cached(`formmoves:1:${id}`, async () => compactMoves(await getJson(`${API}/pokemon/${id}`)))
      : (await loadPokemon(id)).forms[0].moves
  const games = versionGroups.map((vg, i) => [vg, gameRank(vg, i)]).sort((a, b) => a[1] - b[1]).map(([vg]) => vg)
  for (const vg of games) {
    const moves = []
    for (const [name, details] of list) {
      const hit = details.find(([group, method]) => group === vg && method === 'level-up')
      if (hit) moves.push({ name, level: Math.max(1, hit[2]) })
    }
    if (moves.length) return moves.sort((a, b) => a.level - b.level)
  }
  return []
}

/**
 * Every move a Pokémon could be taught (by TM, a tutor or levelling up, in any game): a Set of move
 * names — for teaching it a TM.
 */
export async function teachableMoves(id) {
  const { list } =
    id > 10000
      ? await cached(`formmoves:1:${id}`, async () => compactMoves(await getJson(`${API}/pokemon/${id}`)))
      : (await loadPokemon(id)).forms[0].moves
  return new Set(
    list
      .filter(([, details]) => details.some(([, method]) => method === 'machine' || method === 'tutor' || method === 'level-up'))
      .map(([name]) => name),
  )
}
