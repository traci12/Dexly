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
