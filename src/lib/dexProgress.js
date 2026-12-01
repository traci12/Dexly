import { getBox, getPartner, subscribeBox, subscribePartner } from './partner.js'
import { readPref, writePref } from './prefs.js'

// Your Pokédex progress, like the games: "seen" (you met it in the Adventure) and "caught"
// (you've had one: your starter, a catch, or by evolving). It never goes back, even if you
// release a Pokémon.

let state = normalize(readPref('dexprogress', null))
const listeners = new Set()

function normalize(saved) {
  return { seen: [...new Set(saved?.seen ?? [])], caught: [...new Set(saved?.caught ?? [])] }
}

function save(next) {
  state = next
  writePref('dexprogress', next)
  listeners.forEach((listener) => listener(next))
}

export const getDexProgress = () => state

export function subscribeDexProgress(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** You met species `id`. */
export function markSeen(id) {
  if (!id || state.seen.includes(id)) return
  save({ ...state, seen: [...state.seen, id] })
}

/** You got species `id` (it's seen too). */
export function markCaught(id) {
  if (!id || (state.caught.includes(id) && state.seen.includes(id))) return
  save({
    seen: state.seen.includes(id) ? state.seen : [...state.seen, id],
    caught: state.caught.includes(id) ? state.caught : [...state.caught, id],
  })
}

/** 'caught', 'seen' or null for species `id`. */
export const dexStatus = (progress, id) =>
  progress.caught.includes(id) ? 'caught' : progress.seen.includes(id) ? 'seen' : null

// Whoever you have now counts as caught (also for partners and catches from before this existed).
function registerOwned() {
  const partner = getPartner()
  if (partner) markCaught(partner.id)
  for (const p of getBox()) markCaught(p.id)
}
registerOwned()
subscribePartner(registerOwned)
subscribeBox(registerOwned)
