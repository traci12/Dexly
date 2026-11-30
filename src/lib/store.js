// Tiny key-value store on IndexedDB for Pokémon entries, moves and evolution chains
// (too big for localStorage). Falls back to memory if IndexedDB isn't available.
const DB_NAME = 'dexly'
const STORE = 'kv'

let dbPromise = null
const memory = new Map()

function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'))
        return
      }
      const request = indexedDB.open(DB_NAME, 1)
      request.onupgradeneeded = () => request.result.createObjectStore(STORE)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  }
  return dbPromise
}

export async function storeGet(key) {
  if (memory.has(key)) return memory.get(key)
  try {
    const db = await openDb()
    const value = await new Promise((resolve, reject) => {
      const request = db.transaction(STORE).objectStore(STORE).get(key)
      request.onsuccess = () => resolve(request.result ?? null)
      request.onerror = () => reject(request.error)
    })
    if (value) memory.set(key, value)
    return value
  } catch {
    return null
  }
}

export async function storeSet(key, value) {
  memory.set(key, value)
  try {
    const db = await openDb()
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      tx.objectStore(STORE).put(value, key)
      tx.oncomplete = resolve
      tx.onerror = () => reject(tx.error)
    })
    return true
  } catch {
    return false
  }
}
