import { registerSW } from 'virtual:pwa-register'

// App updates. Every time Dexly opens, comes back to the foreground, and every 30 minutes, it
// asks the server for a newer version. A new version downloads in the background and waits;
// Rotom then tells you (UpdateNotice) and `applyUpdate()` switches over and reloads.

const CHECK_EVERY = 30 * 60 * 1000

let updateSW = null
let registration = null
let ready = false
const listeners = new Set()

export function initUpdates() {
  if (updateSW || typeof window === 'undefined' || !('serviceWorker' in navigator)) return
  updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      ready = true
      listeners.forEach((listener) => listener())
    },
    onRegisteredSW(_url, reg) {
      registration = reg ?? null
      checkForUpdate()
      setInterval(checkForUpdate, CHECK_EVERY)
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') checkForUpdate()
      })
      window.addEventListener('online', checkForUpdate)
    },
  })
}

/** Ask the server for a newer version now. Resolves true if one is ready to install. */
export async function checkForUpdate() {
  if (ready) return true
  if (!registration || !navigator.onLine) return false
  try {
    await registration.update()
  } catch {
    // offline or the server didn't answer: try again later
  }
  return ready
}

/** Wait up to `ms` for a new version to finish downloading. Resolves true if one is ready. */
export function waitForUpdate(ms) {
  if (ready) return Promise.resolve(true)
  return new Promise((resolve) => {
    const done = (value) => {
      clearTimeout(timer)
      listeners.delete(onReady)
      resolve(value)
    }
    const onReady = () => done(true)
    const timer = setTimeout(() => done(false), ms)
    listeners.add(onReady)
  })
}

/** Call `listener` when a new version is ready (right away if it already is). */
export function onUpdateReady(listener) {
  listeners.add(listener)
  if (ready) listener()
  return () => listeners.delete(listener)
}

export const isUpdateReady = () => ready

/** Switch to the new version and reload. */
export function applyUpdate() {
  let reloaded = false
  const reload = () => {
    if (reloaded) return
    reloaded = true
    window.location.reload()
  }
  // The new version takes over the page (controllerchange) → reload into it. Fallback: reload
  // anyway after a moment; the new version is active by then.
  navigator.serviceWorker?.addEventListener('controllerchange', reload, { once: true })
  setTimeout(reload, 3000)
  if (updateSW) updateSW(true)
  else reload()
}
