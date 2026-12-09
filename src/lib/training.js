import { countOf, spendItem, spendItems } from './bag.js'
import { getPartner, updateOwned } from './partner.js'

// Training (the PC's Training tab): your partner trains at the gym — like the Green Gym of Digimon
// World — to raise its EVs (effort values) in one stat, and only that stat.
// Each session takes one Training Ticket (won in Gym rematches, once you're a region's Champion).
// EVs: up to 252 in a stat and 510 in all, as in the games; every 4 EVs is +1 to the stat at Lv. 100
// (lib/battle.js statAt). After training you can try the Bonus Try slot machine: three of a kind
// multiplies what it gained — or a miss halves it.
// Hyper Training: a Silver Bottle Cap (won by beating a region's League again, once you're its
// Champion) makes one stat's IV the best there is, 31 (Lv. 50 and up, as in Scarlet and Violet).

export const STAT_LABELS = ['HP', 'Attack', 'Defense', 'Sp. Atk', 'Sp. Def', 'Speed']
export const EV_STAT_MAX = 252
export const EV_TOTAL_MAX = 510
export const IV_MAX = 31
export const HYPER_LEVEL = 50
export const TICKET = 'training-ticket'
export const BOTTLE_CAP = 'bottle-cap'
export const TICKETS_PER_GYM = 2 // (for each Gym rematch won)

// a session's EVs — all in the stat it trains
export const MAIN_GAIN = 12

// The six training stations — Digimon World's gym, Pokémon-style: one for each stat.
export const STATIONS = [
  { stat: 1, name: 'Punching Log', verb: 'pounds the log', icon: '🥊', color: '#e3350d' },
  { stat: 2, name: 'Boulder Block', verb: 'braces against the boulder', icon: '🪨', color: '#a0703a' },
  { stat: 3, name: 'Target Range', verb: 'blasts the targets', icon: '🎯', color: '#8a5cd6' },
  { stat: 4, name: 'Waterfall Focus', verb: 'meditates under the waterfall', icon: '🌊', color: '#2a8fd6' },
  { stat: 5, name: 'Sprint Track', verb: 'dashes down the track', icon: '👟', color: '#f5b400' },
  { stat: 0, name: 'Hot Spring Feast', verb: 'feasts and soaks in the hot spring', icon: '♨️', color: '#3aa760' },
]
export const stationOf = (stat) => STATIONS.find((s) => s.stat === stat)

const six = (list, fill = 0) => Array.from({ length: 6 }, (_, i) => Math.max(0, Math.round(Number(list?.[i]) || fill)))
/** A Pokémon's EVs: [hp, atk, def, sp. atk, sp. def, speed] (all 0 untrained). */
export const evsOf = (p) => six(p?.evs)
/** Its IVs (0 unless Hyper Trained: 31). */
export const ivsOf = (p) => six(p?.ivs)
export const evTotal = (p) => evsOf(p).reduce((a, b) => a + b, 0)
/** Room left in a stat (its own cap and the total). */
export const evRoom = (p, stat) => Math.max(0, Math.min(EV_STAT_MAX - evsOf(p)[stat], EV_TOTAL_MAX - evTotal(p)))
/** Can this stat still be trained? (no: it's at 252, or all 510 EVs are used) */
export const canTrain = (p, stat) => evRoom(p, stat) > 0

/**
 * What a session adds to `evs` (from before it) with a multiplier: { evs, main } — EVs in the
 * trained stat only, within the caps (252 in it, 510 in all).
 */
export function gainFrom(evs, stat, mult = 1) {
  const next = [...evs]
  const total = next.reduce((a, b) => a + b, 0)
  const room = Math.max(0, Math.min(EV_STAT_MAX - next[stat], EV_TOTAL_MAX - total))
  const main = Math.min(room, Math.max(0, Math.floor(MAIN_GAIN * mult)))
  next[stat] += main
  return { evs: next, main }
}

/**
 * Train your partner at a station: one Training Ticket, and its EVs go up (the normal gain).
 * Returns { before, ...gainFrom } — or null (no ticket, no partner, or the stat can't go higher).
 */
export function train(stat) {
  const p = getPartner()
  if (!p || !canTrain(p, stat) || countOf(TICKET) < 1) return null
  if (!spendItem(TICKET)) return null
  const before = evsOf(p)
  const result = gainFrom(before, stat, 1)
  updateOwned(p.uid, { evs: result.evs })
  return { before, ...result }
}

/**
 * Max training: what training a stat as far as it goes would take — { sessions, gain }: the tickets
 * needed (or as many as you have) and the EVs they'd add (no Bonus Try).
 */
export function maxPlan(p, stat, tickets = countOf(TICKET)) {
  const room = evRoom(p, stat)
  const sessions = Math.min(tickets, Math.ceil(room / MAIN_GAIN))
  return { sessions, gain: Math.min(room, sessions * MAIN_GAIN) }
}

/**
 * Max train a stat: all those sessions at once — one ticket each, +12 EVs each (no Bonus Try), until
 * the stat (or the 510 total) is maxed or the tickets run out. Returns { before, evs, main, sessions },
 * or null.
 */
export function maxTrain(stat) {
  const p = getPartner()
  if (!p || !canTrain(p, stat)) return null
  const { sessions, gain } = maxPlan(p, stat)
  if (sessions < 1 || !spendItems(TICKET, sessions)) return null
  const before = evsOf(p)
  const evs = [...before]
  evs[stat] += gain
  updateOwned(p.uid, { evs })
  return { before, evs, main: gain, sessions }
}

/** The Bonus Try's result: the session counts ×`mult` instead (from its EVs `before` it). */
export function bonusResult(stat, before, mult) {
  const p = getPartner()
  if (!p) return null
  const result = gainFrom(before, stat, mult)
  updateOwned(p.uid, { evs: result.evs })
  return result
}

/** Can a Silver Bottle Cap Hyper Train this stat? */
export const canHyperTrain = (p, stat) => Boolean(p) && p.level >= HYPER_LEVEL && ivsOf(p)[stat] < IV_MAX

/** Hyper Train a stat (one Silver Bottle Cap): its IV becomes 31. True if it worked. */
export function hyperTrain(stat) {
  const p = getPartner()
  if (!canHyperTrain(p, stat) || countOf(BOTTLE_CAP) < 1) return false
  if (!spendItem(BOTTLE_CAP)) return false
  const ivs = ivsOf(p)
  ivs[stat] = IV_MAX
  updateOwned(p.uid, { ivs })
  return true
}

// ---------- the Bonus Try (a slot machine of three reels, like Digimon World's) ----------
// The reels' symbols: the six stations' and the golden one (Digimon World's Golden Poop — here a
// Big Nugget). Three of a kind: the station you trained ×4, another station ×2, the gold ×10; no
// match ×0.5. Like the original it's quietly decided before you spin: half the time a match can't
// happen (the last reel skips past it), 4 in 10 a station match is possible (and a little
// forgiving), 1 in 10 even the gold one is.
export const GOLD = 'gold'
export const REEL = [...STATIONS.map((s) => s.stat), GOLD]
export const BONUS = { trained: 4, other: 2, gold: 10, miss: 0.5 }

/** Each Bonus Try's luck, decided as it starts: 'none' | 'station' | 'gold'. */
export function bonusLuck(random = Math.random) {
  const r = random()
  return r < 0.5 ? 'none' : r < 0.9 ? 'station' : 'gold'
}

/**
 * Where a reel stops when you tap STOP at symbol index `at`: reel 1 stops where you tapped; the
 * others help a little (one symbol either way) towards reel 1's symbol when luck allows it — and
 * reel 3 never lands on it when it doesn't.
 */
export function stopAt(reel, at, first, luck) {
  const n = REEL.length
  if (reel === 0 || first === null) return at
  const target = REEL.indexOf(first)
  const allowed = luck === 'gold' || (luck === 'station' && first !== GOLD)
  const near = [0, 1, -1].map((d) => (at + d + n) % n)
  if (allowed && near.includes(target)) return target
  if (reel === 2 && at === target && !allowed) return (at + 1) % n
  return at
}

/** The multiplier for three stopped symbols, for a session at `stat`. */
export function bonusMult(symbols, stat) {
  const [a, b, c] = symbols
  if (a !== b || b !== c) return BONUS.miss
  if (a === GOLD) return BONUS.gold
  return a === stat ? BONUS.trained : BONUS.other
}
