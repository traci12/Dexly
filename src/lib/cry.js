// Plays a Pokémon's cry (Ogg audio from the PokéAPI cries repo).
// Only one cry plays at a time; starting a new one stops the last.
import { duckMusic } from './music.js'

const CRIES = 'https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest'

export const cryUrl = (id) => `${CRIES}/${id}.ogg`

let current = null

/** Resolves true if the cry started playing, false if the browser couldn't play it. */
export async function playCry(id, url = cryUrl(id)) {
  try {
    current?.pause()
    current = new Audio(url)
    current.volume = 0.6
    duckMusic()
    await current.play()
    return true
  } catch {
    // Autoplay blocked, offline, or the browser can't play Ogg (older iPhones).
    return false
  }
}
