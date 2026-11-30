// How big to draw a Pokémon, from its height in metres, so pictures are true to size:
// Charmander is smaller than Charmeleon, Charizard fills the box, and Pumpkaboo's sizes differ.
// A log scale keeps tiny Pokémon visible (Joltik 0.1 m ≈ 35%) while anything 2.5 m+ fills the box.
const MIN = 0.35
const MAX = 1

export function sizeScale(heightM) {
  if (!heightM || heightM <= 0) return 1
  const scale = 0.8 + 0.5 * Math.log10(heightM)
  return Math.round(Math.min(MAX, Math.max(MIN, scale)) * 1000) / 1000
}

// Breathing speed (seconds per breath) from height: big Pokémon breathe slowly, small ones fast.
// Pidgey-sized (0.3 m) ≈ 1.7 s, Charizard (1.7 m) ≈ 2.7 s, Wailord (14.5 m) ≈ 4 s.
// `id` adds a small per-Pokémon difference so equal heights still don't move in step.
export function breatheSeconds(heightM, id = 0) {
  const jitter = ((id * 37) % 11) * 0.03
  if (!heightM || heightM <= 0) return Math.round((2.1 + ((id * 13) % 9) * 0.15 + jitter) * 100) / 100
  const base = 2.4 + 1.3 * Math.log10(heightM)
  return Math.round((Math.min(4.2, Math.max(1.5, base)) + jitter) * 100) / 100
}

// Where in its breath each Pokémon starts (a negative delay), so a list of them never breathes
// in unison.
export function breatheOffset(id, seconds) {
  return -Math.round(((id * 0.618) % 1) * seconds * 100) / 100
}
