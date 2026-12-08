import { useNobles } from './nobles.js'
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
