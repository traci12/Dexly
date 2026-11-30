import { readPref, writePref } from './prefs.js'

// My Team: up to 6 Pokémon, saved on the device. A member is
// { key, id, form, name, types, art } — `form` is the PokéAPI form/variety name for alternate
// forms (Mega, Alolan…), null for the original.

export const TEAM_MAX = 6

const valid = (list) => (Array.isArray(list) ? list.filter((m) => m && m.key && m.id && Array.isArray(m.types)) : [])

let team = valid(readPref('team', []))
const listeners = new Set()

function save(next) {
  team = next
  writePref('team', next)
  listeners.forEach((listener) => listener(next))
}

export const getTeam = () => team
export const memberKey = (id, form) => `${id}:${form ?? ''}`
export const isInTeam = (key) => team.some((m) => m.key === key)

/** Add a member. Returns false when the team is full or it's already there. */
export function addToTeam(member) {
  if (team.length >= TEAM_MAX || isInTeam(member.key)) return false
  save([...team, member])
  return true
}

export function removeFromTeam(key) {
  save(team.filter((m) => m.key !== key))
}

export function subscribeTeam(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
