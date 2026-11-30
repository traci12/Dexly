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
    const onChange = () => setRoute(parseHash())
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
