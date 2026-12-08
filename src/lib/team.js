import { findOwned, getBox, getPartner, ownedPokemon, partnerName } from './partner.js'
import { readPref, writePref } from './prefs.js'

// My Team: up to 6 of the Pokémon you own (your partner and your PC Box), saved on the device.
// A member is { key, uid, id, form, name, types, art } — `uid` is the owned Pokémon's own id
// (lib/partner.js); its level, held items, form… are read from it, so they stay up to date.

export const TEAM_MAX = 6

const valid = (list) => (Array.isArray(list) ? list.filter((m) => m && m.key && m.id && Array.isArray(m.types)) : [])

// Teams from before: members that match a Pokémon you own (same species, original form) become
// that Pokémon; the rest are dropped.
function migrate(list) {
  if (list.every((m) => m.uid)) return list
  const used = new Set(list.filter((m) => m.uid).map((m) => m.uid))
  return list
    .map((m) => {
      if (m.uid) return m
      const owned = ownedPokemon().find((p) => !used.has(p.uid) && p.id === m.id && !m.form && !p.form)
      if (!owned) return null
      used.add(owned.uid)
      return { ...m, key: `own:${owned.uid}`, uid: owned.uid, form: null }
    })
    .filter(Boolean)
}

let team = migrate(valid(readPref('team', [])))
if (getPartner() || getBox().length) writePref('team', team)
const listeners = new Set()

function save(next) {
  team = next
  writePref('team', next)
  listeners.forEach((listener) => listener(next))
}

export const getTeam = () => team
export const memberKey = (id, form) => `${id}:${form ?? ''}`

/** A team member for a Pokémon you own (`types` from dexStats). */
export const ownedMember = (p, dexStats) => ({
  key: `own:${p.uid}`,
  uid: p.uid,
  id: p.id,
  form: p.form ?? null,
  name: partnerName(p),
  types: dexStats?.types[p.form ?? p.id] ?? dexStats?.types[p.id] ?? [],
  art: null,
})

/** The owned Pokémon behind a team member (null if you no longer have it). */
export const memberOwned = (member) => (member.uid ? findOwned(member.uid) : null)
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

/** Released Pokémon (by uid) leave the team too. */
export function dropFromTeam(uids) {
  const gone = new Set(uids)
  if (team.some((m) => gone.has(m.uid))) save(team.filter((m) => !gone.has(m.uid)))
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
