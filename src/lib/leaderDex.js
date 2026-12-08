import { useSyncExternalStore } from 'react'

import { championsOf, gymsOf, LEAGUES, leagueOf, progressOf } from './league.js'
import { readPref, writePref } from './prefs.js'

// The Leader Dex: every Gym Leader, Elite Four member and Champion, region by region — who you've
// beaten, when you first did, and how many times. Wins are counted from here on; Badges and titles
// won before the Leader Dex existed still count as beaten.

const key = (region, kind, name) => `${region}/${kind === 'gym' ? 'gym' : kind}/${name}`

let state = readPref('leaderDex', {})
const listeners = new Set()
const save = (next) => {
  state = next
  writePref('leaderDex', state)
  listeners.forEach((listener) => listener())
}
const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
const today = () => new Date().toLocaleDateString('en-CA')

/** Your Leader Dex records (re-renders when they change): { [key]: { first, wins, rematches } }. */
export const useLeaderDex = () => useSyncExternalStore(subscribe, () => state)

/** You beat a leader (`league`: the trainer's league info from makeLeader). */
export function recordLeaderWin({ region, kind, who, rematch }) {
  const k = key(region, kind, who)
  const was = state[k] ?? { first: null, wins: 0, rematches: 0 }
  save({ ...state, [k]: { first: was.first ?? today(), wins: was.wins + 1, rematches: was.rematches + (rematch ? 1 : 0) } })
}

/**
 * Every leader in `region`, in the order you meet them: [{ region, kind, index, leader, record,
 * beaten }] — the Gyms (Unova's first by your starter), the gatekeeper, the Elite Four, the Champions.
 */
export function leadersOf(region, league, records, starter = null) {
  const data = leagueOf(region)
  if (!data) return []
  const progress = progressOf(league, region)
  const champion = Boolean(progress.champion)
  const entry = (kind, index, leader, earlier) => {
    const record = records[key(region, kind, leader.name)] ?? null
    return { region, kind, index, leader, record, beaten: Boolean(record) || earlier }
  }
  return [
    ...gymsOf(region, starter).map((g, i) => entry('gym', i, g, Boolean(progress.badges[i]))),
    ...(data.gatekeeper ? [entry('gate', 0, data.gatekeeper, champion || Boolean(progress.gate))] : []),
    ...data.elite.map((e, i) => entry('elite', i, e, champion || progress.elite > i)),
    ...championsOf(region).map((c, i) => entry('champion', i, c, champion || progress.elite > 4 + i)),
  ]
}

/** How many leaders you've beaten, of how many: { beaten, total }. */
export function leaderDexCount(league, records, starter = null) {
  let beaten = 0
  let total = 0
  for (const region of Object.keys(LEAGUES)) {
    for (const l of leadersOf(region, league, records, starter)) {
      total += 1
      if (l.beaten) beaten += 1
    }
  }
  return { beaten, total }
}
