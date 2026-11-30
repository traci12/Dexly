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
