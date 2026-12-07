import { ALL_TYPES, loadType } from './pokeapi.js'

/**
 * The full type chart from PokéAPI's /type data (18 requests the first time, then saved):
 * chart[attacking][defending] = 2 | 1 | 0.5 | 0.
 */
export async function loadTypeChart() {
  const types = await Promise.all(ALL_TYPES.map((t) => loadType(t)))
  const chart = {}
  for (const type of types) {
    const row = Object.fromEntries(ALL_TYPES.map((d) => [d, 1]))
    for (const d of type.to.double) if (d in row) row[d] = 2
    for (const d of type.to.half) if (d in row) row[d] = 0.5
    for (const d of type.to.none) if (d in row) row[d] = 0
    chart[type.name] = row
  }
  return chart
}

/** How much a move of type `attack` hurts a Pokémon with `types`. */
export const multiplier = (chart, attack, types) => types.reduce((m, t) => m * (chart[attack]?.[t] ?? 1), 1)

/**
 * Team analysis:
 * - defense[type] = { weak, resist, pressure } — members taking extra / less damage from it
 *   (pressure: ×4 weighs double)
 * - danger: attacking types where more members are weak than resist (worst first)
 * - covered: types the team's own types hit super effectively; missing: the rest
 * A member may have `attackTypes` (the types it attacks with: its types, plus a Z-Crystal's or
 * Tera Type…) besides `types` (the types it's hit as).
 */
export function analyzeTeam(chart, team) {
  const defense = {}
  for (const attack of ALL_TYPES) {
    let weak = 0
    let resist = 0
    let pressure = 0 // ×2 counts 1, ×4 counts 2; each resist takes 1 off
    for (const member of team) {
      const m = multiplier(chart, attack, member.types)
      if (m > 1) {
        weak += 1
        pressure += Math.log2(m)
      } else if (m < 1) {
        resist += 1
        pressure -= 1
      }
    }
    defense[attack] = { weak, resist, pressure }
  }
  const danger = ALL_TYPES.filter((t) => defense[t].weak > defense[t].resist && defense[t].weak >= 1)
    .map((t) => ({ type: t, score: Math.max(1, defense[t].pressure) }))
    .sort((a, b) => b.score - a.score || defense[b.type].weak - defense[a.type].weak)
  const ownTypes = [...new Set(team.flatMap((m) => m.attackTypes ?? m.types))]
  const covered = ALL_TYPES.filter((d) => ownTypes.some((t) => chart[t]?.[d] === 2))
  const missing = ALL_TYPES.filter((d) => !covered.includes(d))
  return { defense, danger, covered, missing }
}

/**
 * Rotom's picks to fill the team's gaps, best first: Pokémon (from `items` with types/stats in
 * `dexStats`) that resist the team's danger types, hit types it can't yet, don't pile on its
 * weaknesses or repeat its types, with strong base stats.
 * Returns [{ item, types, total, resists, adds, score }].
 */
export function suggestMembers(chart, team, analysis, items, dexStats, count = 8, { minTotal = 400 } = {}) {
  const inTeam = new Set(team.map((m) => m.id))
  const teamTypes = new Set(team.flatMap((m) => m.types))
  const dangerScore = Object.fromEntries(analysis.danger.map((d) => [d.type, d.score]))
  const results = []
  for (const item of items) {
    const types = dexStats.types[item.id]
    const stats = dexStats.stats[item.id]
    if (!types?.length || !stats || inTeam.has(item.id)) continue
    const total = stats.reduce((a, b) => a + b, 0)
    if (total < minTotal) continue // (by default: fully evolved / strong Pokémon only)
    let score = 0
    const resists = []
    for (const attack of ALL_TYPES) {
      const m = multiplier(chart, attack, types)
      const danger = dangerScore[attack] ?? 0
      if (danger && m < 1) {
        score += danger * (m === 0 ? 2.4 : 2)
        resists.push(attack)
      } else if (danger && m > 1) score -= danger * 1.5
      else if (m > 1 && analysis.defense[attack].weak >= 2) score -= 0.6
    }
    const adds = analysis.missing.filter((d) => types.some((t) => chart[t]?.[d] === 2))
    score += adds.length * 1.2
    score -= types.filter((t) => teamTypes.has(t)).length * 0.8
    score += Math.min(2.5, (total - 450) / 80)
    results.push({ item, types, total, resists, adds, score })
  }
  return results.sort((a, b) => b.score - a.score || b.total - a.total).slice(0, count)
}
