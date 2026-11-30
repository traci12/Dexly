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

// ---------- Which Pokémon can join ----------
// By default legendary and mythical Pokémon are left out of team picks and Rotom's suggestions;
// two checkboxes on My Team let them in.

let options = { legendary: false, mythical: false, ...readPref('teamOptions', {}) }
const optionListeners = new Set()

export const getTeamOptions = () => options

export function setTeamOption(name, value) {
  options = { ...options, [name]: Boolean(value) }
  writePref('teamOptions', options)
  optionListeners.forEach((listener) => listener(options))
}

export function subscribeTeamOptions(listener) {
  optionListeners.add(listener)
  return () => optionListeners.delete(listener)
}

/**
 * Whether a species may be added with the current options. `dexStats.species[id]` holds
 * [generation, stage, legendary, mythical]; unknown species are allowed.
 */
export function allowedInTeam(id, dexStats, opts = options) {
  const facts = dexStats?.species?.[id]
  if (!facts) return true
  if (facts[3] && !opts.mythical) return false
  if (facts[2] && !opts.legendary) return false
  return true
}

/** "legendary" / "mythical" / null — for labels. */
export function specialKind(id, dexStats) {
  const facts = dexStats?.species?.[id]
  return facts?.[3] ? 'mythical' : facts?.[2] ? 'legendary' : null
}
