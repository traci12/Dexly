// Small wrapper around localStorage for data pulled from PokéAPI.
// Bump VERSION when the saved shape changes; entries from older versions are removed.
const VERSION = 'v4'
const PREFIX = `dexly:${VERSION}:`

function removeOldVersions() {
  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith('dexly:') && !key.startsWith(PREFIX))
      .forEach((key) => localStorage.removeItem(key))
  } catch {
    // Storage unavailable; nothing to clean.
  }
}

removeOldVersions()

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
