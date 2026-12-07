// Status conditions, as in the games.
//
// Lasting (one at a time, shown on the HP box; cleared after the battle):
// - Burn (BRN): loses 1/16 of its max HP each turn; its physical moves do half damage. Fire types can't be burned.
// - Poison (PSN): loses 1/8 each turn. Badly poisoned (Toxic, Poison Fang): 1/16, then 2/16, 3/16…
//   Poison and Steel types can't be poisoned.
// - Paralysis (PAR): half Speed; 1 in 4 turns it can't move. Electric types can't be paralyzed.
// - Sleep (SLP): can't move for 1–3 turns, then wakes up.
// - Freeze (FRZ): can't move; 1 in 5 turns it thaws (a Fire move it uses thaws it, and so does
//   being hit by one). Ice types can't be frozen.
// For a while:
// - Confusion: 2–5 turns; 1 in 3 turns it hurts itself instead of moving.
// - Flinch: hit first by a flinching move (Bite, Headbutt…), it can't move that turn.

export const AILMENT_STATUS = { burn: 'brn', poison: 'psn', paralysis: 'par', sleep: 'slp', freeze: 'frz' }
// moves that badly poison
export const TOXIC_MOVES = new Set(['toxic', 'poison-fang'])

export const STATUS_LABEL = { brn: 'BRN', psn: 'PSN', tox: 'PSN', par: 'PAR', slp: 'SLP', frz: 'FRZ' }

const IMMUNE = { brn: ['fire'], psn: ['poison', 'steel'], tox: ['poison', 'steel'], par: ['electric'], frz: ['ice'], slp: [] }

/** Is a Pokémon of these types immune to this status? */
export const typeImmune = (status, types = []) => IMMUNE[status]?.some((t) => types.includes(t)) ?? false

/** "… was burned!" */
export const INFLICTED = {
  brn: 'was burned!',
  psn: 'was poisoned!',
  tox: 'was badly poisoned!',
  par: 'is paralyzed! It may be unable to move!',
  slp: 'fell asleep!',
  frz: 'was frozen solid!',
  confusion: 'became confused!',
}

/** "… is already burned!" */
export const ALREADY = {
  brn: 'is already burned!',
  psn: 'is already poisoned!',
  tox: 'is already poisoned!',
  par: 'is already paralyzed!',
  slp: 'is already asleep!',
  frz: 'is already frozen!',
  confusion: 'is already confused!',
}

/** The status a move causes (`brn`, `tox`, `confusion`…), or null. */
export function statusOf(move) {
  if (move.ailment === 'confusion') return 'confusion'
  const status = AILMENT_STATUS[move.ailment]
  if (!status) return null
  return status === 'psn' && TOXIC_MOVES.has(move.id) ? 'tox' : status
}

/** The Bag's status medicine: what each cures. */
export const CURES = {
  'full-heal': ['brn', 'psn', 'tox', 'par', 'slp', 'frz', 'confusion'],
  antidote: ['psn', 'tox'],
  'paralyze-heal': ['par'],
  awakening: ['slp'],
  'burn-heal': ['brn'],
  'ice-heal': ['frz'],
}
