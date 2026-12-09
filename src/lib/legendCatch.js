import { NOBLES, useNobles } from './nobles.js'
import { awardRibbon, getBox, getPartner } from './partner.js'
import { MARKS } from './ribbons.js'
import { isRoamKey, ROAMERS } from './roamers.js'
import { TRIALS } from './trials.js'

// A legendary you've beaten — a trial's (lib/trials.js), Arceus in the Hall of Origin, a roaming
// legendary — is calm and waiting: you must catch it now. Like the Pokémon League, the Adventure
// is the only screen until you do (even after reopening the app).

/** Which region a roaming legendary's key ('roam-144') belongs to. */
export const roamRegion = (key) =>
  Object.entries(ROAMERS).find(([, r]) => r.species.includes(Number(key.slice(5))))?.[0] ?? null

/** The legendary you must catch now (its key: a trial's id, 'origin', 'roam-<id>') — or null. */
export const legendToCatch = (nobles) =>
  Object.keys(nobles).find((key) => nobles[key] === 'calmed' && (key === 'origin' || TRIALS[key] || isRoamKey(key))) ??
  null

/** The region where legendary `key` waits. */
export const legendRegion = (key) =>
  !key ? null : key === 'origin' ? 'hisui' : (TRIALS[key]?.region ?? (isRoamKey(key) ? roamRegion(key) : null))

/** The legendary you must catch now (re-renders when it changes), or null. */
export const useLegendToCatch = () => legendToCatch(useNobles())

// ---------- marks for legendaries caught before marks existed ----------
// (the Pokémon a mark belongs to: its species and form — and the ball it was caught in, if only one works)
const markTarget = (key) =>
  key.startsWith('noble-')
    ? { id: NOBLES[Number(key.slice(6))]?.species, ball: 'laorigin-ball' }
    : key === 'origin'
    ? { id: 493, ball: 'laorigin-ball' }
    : key === 'shaymin'
      ? { id: 492 }
      : key === 'zygarde'
        ? { id: 718, form: 10181 }
        : isRoamKey(key)
          ? { id: Number(key.slice(5)) }
          : TRIALS[key]
            ? { id: TRIALS[key].species, ball: TRIALS[key].masterOnly ? 'master-ball' : TRIALS[key].region === 'hisui' ? 'laorigin-ball' : null }
            : null
const shayminCame = (nobles) => Object.entries(TRIALS).some(([id, t]) => t.then === 'shaymin' && nobles[id] === 'caught')

/**
 * A legendary you caught before its mark existed (Mewtwo from the Rocket Hideout…) gets it now: the
 * one you caught there (its species, not a gift; caught in the ball it needs, the earliest first).
 * Returns how many marks were given.
 */
export function markCaughtLegends(nobles) {
  const owned = [getPartner(), ...getBox()].filter(Boolean)
  let given = 0
  for (const mark of MARKS) {
    const caught =
      mark.for === 'shaymin'
        ? shayminCame(nobles)
        : mark.for.startsWith('noble-')
          ? nobles[mark.for.slice(6)] === 'caught'
          : nobles[mark.for] === 'caught'
    if (!caught || owned.some((p) => p.ribbons?.includes(mark.id))) continue
    const target = markTarget(mark.for)
    if (!target) continue
    const pick = owned
      .filter((p) => p.id === target.id && !p.gift && (target.form === undefined || p.form === target.form))
      .sort(
        (a, b) =>
          Number(Boolean(target.ball) && b.ball === target.ball) - Number(Boolean(target.ball) && a.ball === target.ball) ||
          String(a.caughtOn ?? '').localeCompare(String(b.caughtOn ?? '')),
      )[0]
    if (pick) given += awardRibbon([pick.uid], mark.id)
  }
  return given
}
