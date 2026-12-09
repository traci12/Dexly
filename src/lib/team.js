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

/** Move the member `fromKey` to where `toKey` is (the ones between shift over). */
export function moveInTeam(fromKey, toKey) {
  const from = team.findIndex((m) => m.key === fromKey)
  const to = team.findIndex((m) => m.key === toKey)
  if (from < 0 || to < 0 || from === to) return
  const next = [...team]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  save(next)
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

