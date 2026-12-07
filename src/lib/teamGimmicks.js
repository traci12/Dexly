import { ITEMS } from './bag.js'
import { gmaxOf } from './gmax.js'
import { heldIds, isExperimentchu, megaFits, zFits } from './held.js'
import { masteryFits } from './mastery.js'
import { ALL_TYPES } from './pokeapi.js'
import { TERAPAGOS } from './tera.js'
import { multiplier } from './teamAnalysis.js'

// What a Pokémon you own can do in battle with what it holds — for My Team: its Mega forms (and
// their types), Gigantamax / Dynamax (and its Max Move's type), its Z-Crystal's type, its Tera
// Type, Strong / Agile Style — and how each changes the types it's hit as and attacks with.

/** { items, megas: [{ id, label, types, stone }], gmax: { kind, type, move } | null, z: { type, name } | null, tera, style } */
export function gimmicksOf(p, dexStats) {
  const items = heldIds(p)
    .map((id) => (ITEMS[id] ? { id, ...ITEMS[id] } : null))
    .filter(Boolean)
  const megas = items
    .filter((item) => megaFits(item, p))
    .map((item) => {
      const variant = item.name.match(/ ([XYZ])$/)?.[1]
      return {
        id: item.megaForm,
        label: variant ? `Mega ${variant}` : 'Mega',
        types: dexStats?.types[item.megaForm] ?? null,
        stone: item.id,
      }
    })
    .filter((m) => m.types)
  const soup = items.some((i) => i.effect === 'max-soup')
  const g = soup ? gmaxOf(p) : null
  const gmax = g
    ? { kind: 'Gigantamax', type: g.type, move: g.move }
    : soup && isExperimentchu(p)
      ? { kind: 'Dynamax', type: 'electric', move: 'Max Sparksurf' }
      : null
  const crystal = items.find((i) => i.zType && zFits(i, p.id, p.form))
  const z = crystal ? { type: crystal.zType, name: crystal.zMove?.name ?? crystal.name, item: crystal.id } : null
  const shard = items.find((i) => i.kind === 'tera' && (p.id !== TERAPAGOS || i.teraType === 'stellar'))
  const style = items.some((i) => i.effect === 'seed-of-mastery') && (isExperimentchu(p) || masteryFits(dexStats, p))
  return { items, megas, gmax, z, tera: shard?.teraType ?? null, style }
}

/**
 * The types it's hit as, and attacks with, in a form: `mega` (an index into megas, or null) and
 * `tera` (Terastallized or not). Attacks: its types, plus its Z-Crystal's, its Tera Type's and its
 * Max Move's types. (Stellar keeps its types.)
 */
export function battleTypes(baseTypes, gimmicks, { mega = null, tera = false } = {}) {
  const shape = mega !== null && gimmicks.megas[mega] ? gimmicks.megas[mega].types : baseTypes
  const teraType = tera && gimmicks.tera && gimmicks.tera !== 'stellar' ? gimmicks.tera : null
  const defense = teraType ? [teraType] : shape
  const attack = [
    ...new Set([
      ...shape,
      ...(teraType ? [teraType] : []),
      ...(gimmicks.z ? [gimmicks.z.type] : []),
      ...(gimmicks.gmax ? [gimmicks.gmax.type] : []),
    ]),
  ]
  return { defense, attack }
}

/** Its weaknesses: { x4, x2, half, quarter, immune } — attacking types, by how much they hurt. */
export function weaknessesOf(chart, types) {
  const out = { x4: [], x2: [], half: [], quarter: [], immune: [] }
  for (const attack of ALL_TYPES) {
    const m = multiplier(chart, attack, types)
    if (m >= 4) out.x4.push(attack)
    else if (m >= 2) out.x2.push(attack)
    else if (m === 0) out.immune.push(attack)
    else if (m <= 0.25) out.quarter.push(attack)
    else if (m < 1) out.half.push(attack)
  }
  return out
}

/** The types its attacking types hit super effectively. */
export const coverageOf = (chart, attackTypes) => ALL_TYPES.filter((d) => attackTypes.some((t) => chart[t]?.[d] === 2))
