// Small wrapper around localStorage for data pulled from PokéAPI.
// Bump VERSION if the saved shape changes, so old entries are ignored.
const VERSION = 'v1'
const PREFIX = `dexly:${VERSION}:`

export function readCache(key) {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function writeCache(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
    return true
  } catch {
    // Storage full or unavailable (e.g. private mode): the app still works, just without saving.
    return false
  }
}
