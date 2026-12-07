import { useEffect, useState } from 'react'

// Hash-based routes (#/dex, #/dex/25, #/dex/59/arcanine-hisui) so links, refresh and the back
// button work on static hosting without extra server config.
function parseHash() {
  const [screen = '', id, form] = window.location.hash.replace(/^#\/?/, '').split('/')
  const number = Number(id)
  return {
    screen,
    id: Number.isInteger(number) && number > 0 ? number : null,
    form: form ? decodeURIComponent(form) : null,
  }
}

export function useHashRoute() {
  const [route, setRoute] = useState(parseHash)

  useEffect(() => {
    const onChange = () => {
      // held back (a battle in progress): straight back to that screen, and ask first
      if (leaveGuard && window.location.hash !== leaveGuard.hash) {
        const target = window.location.hash || '#/'
        const { hash, onBlock } = leaveGuard
        replaceRoute(hash.replace(/^#/, ''))
        onBlock(target)
        return
      }
      setRoute(parseHash())
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  return route
}

export function navigate(path) {
  window.location.hash = path
}

// The screens visited in this session, so "back" can return to the previous screen. A hash that
// matches the one before the current is a step back (browser back button or goBack()).
const visited = typeof window !== 'undefined' ? [window.location.hash || '#/'] : []
let replacing = false

if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', () => {
    const hash = window.location.hash || '#/'
    if (replacing) {
      replacing = false
      visited[visited.length - 1] = hash
    } else if (visited.length > 1 && visited[visited.length - 2] === hash) visited.pop()
    else visited.push(hash)
  })
}

/** Go to `path` without adding a history step (e.g. ◀ / ▶ between Pokémon). */
export function replaceRoute(path) {
  replacing = true
  window.location.replace(`#${path}`)
}

/** Back to the previous screen in the app, or to `fallback` if this is the first one. */
export function goBack(fallback = '/dex') {
  if (visited.length > 1) window.history.back()
  else replaceRoute(fallback)
}

// Leaving a screen can be held back — the Adventure in the middle of a battle: links to other
// screens (and the back button) ask first. `guard` = { hash: '#/adventure', onBlock(targetHash) }.
let leaveGuard = null

export function setLeaveGuard(guard) {
  leaveGuard = guard
}

/** Leave after all (the guard is dropped): go to `target` ('#/pc'…). */
export function leaveAnyway(target) {
  leaveGuard = null
  window.location.hash = target
}

if (typeof window !== 'undefined') {
  // (capture: before the link — or the tab bar's own handler — does anything)
  document.addEventListener(
    'click',
    (event) => {
      if (!leaveGuard) return
      const link = event.target.closest?.('a[href^="#"]')
      const target = link?.getAttribute('href')
      if (!target || target === leaveGuard.hash || target === window.location.hash) return
      event.preventDefault()
      event.stopPropagation()
      leaveGuard.onBlock(target)
    },
    true,
  )
}
