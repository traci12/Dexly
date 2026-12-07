import { receive } from './bag.js'
import { addCaught, dayOf } from './partner.js'
import { readPref, writePref } from './prefs.js'

// Mystery Gift: gifts handed out "via the internet". The list is a JSON file on Dexly's own site
// (public/mystery-gifts.json), fetched fresh each time, so new gifts can be added without an app
// update. Each gift can be received once on this device: a Pokémon (sent to the PC Box) and/or
// items (into the Bag).

const URL_ = `${import.meta.env.BASE_URL}mystery-gifts.json`

let state = { received: [], ...readPref('mysterygifts', {}) }
const listeners = new Set()

function save(next) {
  state = next
  writePref('mysterygifts', next)
  listeners.forEach((listener) => listener(next))
}

export const getMysteryGifts = () => state
export function subscribeMysteryGifts(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Connect and get the gifts on offer today (throws if offline). */
export async function fetchGifts(now = new Date()) {
  const response = await fetch(`${URL_}?t=${now.getTime()}`, { cache: 'no-store' })
  if (!response.ok) throw new Error(`Mystery Gift: ${response.status}`)
  const { gifts = [] } = await response.json()
  const today = dayOf(now)
  return gifts.filter((g) => (!g.from || g.from <= today) && (!g.until || today <= g.until))
}

export const isReceived = (gift) => state.received.includes(gift.id)

/** Receive a gift: its Pokémon goes to your PC Box, its items to your Bag. Once per gift. */
export function receiveGift(gift) {
  if (isReceived(gift)) return false
  if (gift.pokemon) {
    addCaught({
      id: gift.pokemon.id,
      form: gift.pokemon.form ?? null,
      species: gift.pokemon.species,
      level: gift.pokemon.level ?? 5,
      moves: gift.pokemon.moves ?? [],
      held: gift.pokemon.held ?? null,
      gift: gift.title,
    })
  }
  if (gift.items || gift.money) receive({ items: gift.items ?? {}, money: gift.money ?? 0 }, 'Mystery Gift')
  save({ ...state, received: [...state.received, gift.id] })
  return true
}
