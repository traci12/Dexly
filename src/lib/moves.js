import { statusOf } from './conditions.js'
import { eggMoves, learnset, loadBattleMove } from './pokeapi.js'

// Which moves a Pokémon knows: like the games, up to 4 of its level-up moves. When a new one
// comes along and all 4 slots are full, you choose which to forget (or not to learn it). Only
// moves the battle engine can play are learned: attacks, moves that change stats (Growl, Tail
// Whip, Growth…), healing moves, and moves that cause a status condition (Thunder Wave, Sleep
// Powder, Toxic, Will-O-Wisp, Confuse Ray…; lib/conditions.js) — and Rest.

/** Can a battle in Dexly use this move? */
export const usable = (move) =>
  Boolean(move) &&
  ((move.category !== 'status' && move.power > 0) ||
    move.statChanges?.length > 0 ||
    move.healing > 0 ||
    Boolean(statusOf(move)) ||
    move.id === 'rest')

async function usableMoves(names) {
  const details = await Promise.all(names.map((name) => loadBattleMove(name).catch(() => null)))
  return details.filter(usable)
}

/** The (up to) 4 moves a Pokémon of species `id` knows at `level`: move details, oldest first. */
export async function movesAt(id, level) {
  const moves = await learnset(id)
  const names = []
  for (const m of moves) if (m.level <= level && !names.includes(m.name)) names.push(m.name)
  const details = await usableMoves(names)
  return details.slice(-4)
}

/**
 * An egg move it could know (DexNav finds): one usable egg move it doesn't already know, picked
 * with `random`, as move details — or null.
 */
export async function pickEggMove(id, known, random = Math.random) {
  const names = (await eggMoves(id)).filter((name) => !known.includes(name))
  for (let tries = 0; tries < 4 && names.length; tries++) {
    const [name] = names.splice(Math.floor(random() * names.length), 1)
    const move = await loadBattleMove(name).catch(() => null)
    if (usable(move)) return move
  }
  return null
}

/**
 * Moves learned between `fromLevel` (exclusive) and `toLevel` (inclusive) by species `id`, which
 * knows `known` (move ids). New moves fill free slots right away; once all 4 slots are full, the
 * rest wait for you to choose what to forget (like the games).
 * Returns { moves: [ids], learned: [move details], waiting: [move details] }.
 */
export async function learnOnLevelUp(id, known, fromLevel, toLevel) {
  const moves = await learnset(id)
  const current = [...known]
  const learned = []
  const waiting = []
  for (const m of moves) {
    if (m.level <= fromLevel || m.level > toLevel || current.includes(m.name) || waiting.some((w) => w.id === m.name)) continue
    const incoming = await loadBattleMove(m.name).catch(() => null)
    if (!usable(incoming)) continue
    if (current.length < 4) {
      current.push(m.name)
      learned.push(incoming)
    } else waiting.push(incoming)
  }
  return { moves: current, learned, waiting }
}

// When PokéAPI can't be reached: one simple move of each of the Pokémon's types, plus Tackle.
const BASIC = {
  normal: ['Tackle', 40], fire: ['Ember', 40], water: ['Water Gun', 40], electric: ['Thunder Shock', 40],
  grass: ['Vine Whip', 45], ice: ['Powder Snow', 40], fighting: ['Rock Smash', 40], poison: ['Poison Sting', 15],
  ground: ['Mud-Slap', 20], flying: ['Gust', 40], psychic: ['Confusion', 50], bug: ['Bug Bite', 60],
  rock: ['Rock Throw', 50], ghost: ['Astonish', 30], dragon: ['Dragon Breath', 60], dark: ['Bite', 60],
  steel: ['Metal Claw', 50], fairy: ['Fairy Wind', 40],
}
const SPECIAL_TYPES = new Set(['fire', 'water', 'electric', 'grass', 'ice', 'psychic', 'dragon', 'fairy', 'flying', 'ground', 'poison'])

export function basicMoves(types) {
  return [...new Set(['normal', ...types])].map((type) => {
    const [name, power] = BASIC[type] ?? BASIC.normal
    return {
      id: name.toLowerCase().replace(/ /g, '-'),
      name,
      type,
      category: SPECIAL_TYPES.has(type) ? 'special' : 'physical',
      power,
      accuracy: 100,
      pp: 25,
      priority: 0,
      target: 'selected-pokemon',
      effect: 'damage',
      statChanges: [],
      statChance: 0,
      drain: 0,
      healing: 0,
      critRate: 0,
      minHits: null,
      maxHits: null,
    }
  })
}

/** Move details for a list of move ids (skipping any that fail to load). */
export async function loadMoves(names) {
  return usableMoves(names ?? [])
}
