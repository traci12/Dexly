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

// every gift out today (code-only ones too)
async function giftsToday(now) {
  const response = await fetch(`${URL_}?t=${now.getTime()}`, { cache: 'no-store' })
  if (!response.ok) throw new Error(`Mystery Gift: ${response.status}`)
  const { gifts = [] } = await response.json()
  const today = dayOf(now)
  return gifts.filter((g) => (!g.from || g.from <= today) && (!g.until || today <= g.until))
}

/** Connect and get the gifts on offer today (throws if offline). Gifts with a code aren't listed. */
export async function fetchGifts(now = new Date()) {
  return (await giftsToday(now)).filter((g) => !g.code)
}

// codes ignore case, spaces and dashes
const cleanCode = (code) => String(code ?? '').toUpperCase().replace(/[\s-]/g, '')

/** The gift for a Mystery Gift code (connects; throws if offline), or null if no gift has that code today. */
export async function findCodeGift(code, now = new Date()) {
  const wanted = cleanCode(code)
  if (!wanted) return null
  return (await giftsToday(now)).find((g) => g.code && cleanCode(g.code) === wanted) ?? null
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
      shiny: Boolean(gift.pokemon.shiny),
      abilitySlot: gift.pokemon.ability === 'hidden' ? 3 : (gift.pokemon.abilitySlot ?? null),
      // any other ability named is a special one it has (Battle Bond)
      ability: gift.pokemon.ability && gift.pokemon.ability !== 'hidden' ? gift.pokemon.ability : null,
      gift: gift.title,
    })
  }
  if (gift.items || gift.money) receive({ items: gift.items ?? {}, money: gift.money ?? 0 }, 'Mystery Gift')
  save({ ...state, received: [...state.received, gift.id] })
  return true
}
