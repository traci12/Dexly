import { readPref, writePref } from './prefs.js'

// Your Trainer record (the Trainer tab): counts kept as you play, from when this was added.
// What you own (Pokémon, shinies, the Pokédex, money) is counted live from your PC and Bag.
const EMPTY = {
  since: null, // first day on record (ISO date)
  wildWins: 0, // wild battles won
  wildLosses: 0, // wild battles lost (your partner fainted)
  runs: 0, // got away from wild Pokémon
  trainerWins: 0, // Trainer battles won
  trainerLosses: 0, // Trainer battles lost (your whole team fainted)
  foesDefeated: 0, // Pokémon knocked out: wild ones and Trainers' Pokémon
  catches: 0, // Pokémon caught
  shinyCatches: 0, // shiny Pokémon caught
  shiniesSeen: 0, // shiny wild Pokémon met
  evolutions: 0, // your Pokémon that evolved
  prizeMoney: 0, // ₽ won from Trainers
  bestChain: 0, // longest DexNav chain
  gymWins: 0, // Gym Leaders (and Trial Captains) beaten
  eliteWins: 0, // Elite Four battles won
  championships: 0, // Champions beaten
  rematchWins: 0, // Gym Leaders, Elite Four and Champions beaten again (once you're that region's Champion)
  ribbons: 0, // ribbons your Pokémon have earned
}

let state = { ...EMPTY, ...readPref('trainerStats', {}) }
if (!state.since) {
  state = { ...state, since: new Date().toLocaleDateString('en-CA') } // (local date, YYYY-MM-DD)
  writePref('trainerStats', state)
}
const listeners = new Set()

function save(next) {
  state = next
  writePref('trainerStats', state)
  listeners.forEach((listener) => listener())
}

export const getTrainerStats = () => state

export function subscribeTrainerStats(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Add `n` to a count ('wildWins', 'catches'…). */
export function bumpStat(key, n = 1) {
  if (!n) return
  save({ ...state, [key]: (state[key] ?? 0) + n })
}

/** Keep the highest value seen ('bestChain'). */
export function bestStat(key, value) {
  if (value > (state[key] ?? 0)) save({ ...state, [key]: value })
}
