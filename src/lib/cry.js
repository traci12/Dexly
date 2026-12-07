// Pokémon cries (Ogg files from the PokéAPI cries repo), played through the shared Web Audio
// context. Each cry is downloaded and decoded once (and can be preloaded while its picture
// loads), so it starts instantly when it's time to play.
import { getAudioContext } from './audio.js'
import { duckMusic } from './music.js'

const CRIES = 'https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest'

export const cryUrl = (id) => `${CRIES}/${id}.ogg`

const buffers = new Map() // url → Promise<AudioBuffer>

/** Download + decode a cry ahead of time. Safe to call repeatedly. */
export function preloadCry(url) {
  const ctx = getAudioContext()
  if (!ctx || !url) return Promise.reject(new Error('No audio'))
  if (!buffers.has(url)) {
    const loading = fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error(`Cry ${response.status}`)
        return response.arrayBuffer()
      })
      .then((data) => new Promise((resolve, reject) => ctx.decodeAudioData(data, resolve, reject)))
    loading.catch(() => buffers.delete(url))
    buffers.set(url, loading)
  }
  return buffers.get(url)
}

let current = null
let sequence = 0

// Rotom's (and its forms') cries on the start screen play quieter, under its dialogue and the
// tap sounds.
export const START_SCREEN_CRY = 0.35

/**
 * Play a cry. Resolves true if it played, false if the browser couldn't (e.g. no Ogg support).
 * `volume` scales the normal cry volume (e.g. 0.4 for background cries on the start screen);
 * `rate` below 1 plays it deeper and slower; `echo` adds a booming echo (a Gigantamax roar).
 */
export async function playCry(id, url = cryUrl(id), { volume = 1, rate = 1, echo = false } = {}) {
  const ctx = getAudioContext()
  if (!ctx) return false
  const mine = ++sequence
  try {
    const buffer = await preloadCry(url)
    if (ctx.state !== 'running') await ctx.resume()
    // A newer cry was requested while this one loaded, or sound isn't allowed yet.
    if (mine !== sequence || ctx.state !== 'running') return false
    try {
      current?.stop()
    } catch {
      // already finished
    }
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = rate
    const gain = ctx.createGain()
    // Cry recordings are loud; keep them level with the app's sound effects.
    gain.gain.value = 0.28 * volume
    source.connect(gain).connect(ctx.destination)
    if (echo) {
      // a big hall: repeating, fading, slightly muffled echoes
      const delay = ctx.createDelay(1)
      delay.delayTime.value = 0.22
      const feedback = ctx.createGain()
      feedback.gain.value = 0.42
      const tone = ctx.createBiquadFilter()
      tone.type = 'lowpass'
      tone.frequency.value = 2200
      gain.connect(delay)
      delay.connect(tone).connect(feedback).connect(delay)
      tone.connect(ctx.destination)
    }
    duckMusic(buffer.duration / rate + (echo ? 1.2 : 0.3))
    source.start()
    current = source
    return true
  } catch {
    return false
  }
}

// A cry requested when opening a Pokémon (from the list, ◀ / ▶ or the evolution chart). The
// detail page plays it once that Pokémon's data and picture have loaded.
let queued = null

export function queueCry(id, url = cryUrl(id)) {
  queued = { id, url }
  preloadCry(url).catch(() => {})
}

/** The cry queued for this Pokémon, if any (doesn't clear it). */
export const peekQueuedCry = (id) => (queued?.id === id ? queued.url : null)

export function clearQueuedCry() {
  queued = null
}

/**
 * A Pokémon's own cry ({ id, form }): its form's when it has one (Partner Pikachu's "Pika pika!",
 * a regional form's, a Mega form's…), otherwise its species'. Same options as playCry.
 */
export async function playPokemonCry(p, options) {
  if (!p) return false
  const form = p.form ?? null
  if (form && form !== p.id) {
    // check the form's cry exists first (so a missing one falls back to the species' at once)
    const found = await preloadCry(cryUrl(form)).then(
      () => true,
      () => false,
    )
    if (found) return playCry(form, undefined, options)
  }
  return playCry(p.id, undefined, options)
}
