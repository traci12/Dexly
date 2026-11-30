// localStorage holds the small species list (read synchronously on screen load).
// Bigger data (entries, moves, evolution chains) lives in IndexedDB — see store.js.
const VERSION = 'v4'
const PREFIX = `dexly:${VERSION}:`

function removeStaleKeys() {
  try {
    Object.keys(localStorage)
      .filter(
        (key) =>
          // Only data keys (dexly:v1:, dexly:v2:, …) — never settings like dexly:pref:animated.
          /^dexly:v\d+:/.test(key) &&
          // older versions, and Pokémon entries that now live in IndexedDB
          (!key.startsWith(PREFIX) || key.startsWith(`${PREFIX}pokemon:`)),
      )
      .forEach((key) => localStorage.removeItem(key))
  } catch {
    // Storage unavailable; nothing to clean.
  }
}

removeStaleKeys()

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
