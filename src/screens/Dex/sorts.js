// Sort options. Stats sort highest first; number and name go up.
export const SORTS = [
  { key: 'number', label: 'Number' },
  { key: 'name', label: 'Name' },
  { key: 'total', label: 'Total', short: 'Total' },
  { key: 'hp', label: 'HP', short: 'HP', stat: 0 },
  { key: 'attack', label: 'Attack', short: 'Atk', stat: 1 },
  { key: 'defense', label: 'Defense', short: 'Def', stat: 2 },
  { key: 'special-attack', label: 'Sp. Atk', short: 'SpA', stat: 3 },
  { key: 'special-defense', label: 'Sp. Def', short: 'SpD', stat: 4 },
  { key: 'speed', label: 'Speed', short: 'Spe', stat: 5 },
]

// A Pokémon's value for a stat sort ('total' = sum of base stats); null if unknown.
export function statValue(sort, stats) {
  if (!stats) return null
  if (sort.key === 'total') return stats.reduce((a, b) => a + b, 0)
  return sort.stat === undefined ? null : stats[sort.stat]
}
