// Small user preferences kept in localStorage (e.g. animated sprites on/off).
const PREFIX = 'dexly:pref:'

export function readPref(name, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + name)
    return raw === null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}

export function writePref(name, value) {
  try {
    localStorage.setItem(PREFIX + name, JSON.stringify(value))
  } catch {
    // Not saved; the setting still works for this visit.
  }
}
