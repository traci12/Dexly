import { readCache, writeCache } from './cache.js'

// Every species' height in one small download: PokéAPI's own data table (≈47 KB, 1 request)
// instead of 1025 API calls. Saved in localStorage and refreshed monthly.
const CSV = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/pokemon.csv'
const KEY = 'heights'
const MAX_AGE = 30 * 24 * 60 * 60 * 1000

/** Saved heights: array indexed by species id, in decimetres (0 = unknown), or null. */
export function savedHeights() {
  const saved = readCache(KEY)
  return Array.isArray(saved?.dm) ? saved.dm : null
}

let pending = null

/** Heights from the saved copy if it's fresh, otherwise downloaded (once per visit). */
export function loadHeights() {
  const saved = readCache(KEY)
  if (Array.isArray(saved?.dm) && Date.now() - saved.at < MAX_AGE) return Promise.resolve(saved.dm)
  pending ??= fetch(CSV)
    .then((response) => {
      if (!response.ok) throw new Error(`Heights: HTTP ${response.status}`)
      return response.text()
    })
    .then((text) => {
      // id,identifier,species_id,height,weight,base_experience,order,is_default
      const dm = []
      for (const line of text.split('\n').slice(1)) {
        const cols = line.split(',')
        if (cols[7]?.trim() !== '1') continue // the species' default Pokémon only
        const speciesId = Number(cols[2])
        const height = Number(cols[3])
        if (speciesId > 0 && height > 0) dm[speciesId] = height
      }
      const compact = Array.from(dm, (h) => h ?? 0)
      writeCache(KEY, { at: Date.now(), dm: compact })
      return compact
    })
    .catch((error) => {
      pending = null
      // Keep using an old copy if there is one.
      if (Array.isArray(saved?.dm)) return saved.dm
      throw error
    })
  return pending
}
