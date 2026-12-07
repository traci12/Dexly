import { REGION_ADJECTIVE, regionalFormOf } from './dexStats.js'
import { formatName } from './pokeapi.js'

// When a Pokémon evolves in Dexly (rules from PokéAPI's evolution table, see dexStats.js):
// - on a level-up: at its level (Charmander → Charmeleon at 16); some only by day or by night
//   (Rockruff), some need a strong bond — 4 hearts or more (Pichu → Pikachu; Eevee → Espeon by
//   day, Umbreon at night) — and Sylveon also needs Eevee to know a Fairy-type move;
// - using an evolution stone or item from the Poké Mart (Eevee + Fire Stone → Flareon…);
// - using a Link Cable: every trade evolution (Kadabra → Alakazam, Onix → Steelix…).
// Where several level-up evolutions fit at once (Wurmple, Tyrogue), it's a surprise.

export const FRIENDSHIP_AFFECTION = 80

/** 'day' (6:00–17:59 on your device) or 'night'. */
export const timeOfDay = (now = new Date()) => (now.getHours() >= 6 && now.getHours() < 18 ? 'day' : 'night')

const pickOne = (list, random) => list[Math.floor(random() * list.length)]
const result = (option) => (option ? { to: option[0], name: formatName(option[1]) } : null)

/**
 * What species `id` evolves into on a level-up now, or null: { to, name }.
 * `context`: { affection, moveTypes (types of the moves it knows), time ('day' | 'night') }.
 */
export function nextEvolution(dexStats, id, level, context = {}, random = Math.random) {
  const { affection = 0, moveTypes = [], time = timeOfDay() } = context
  const fits = (dexStats?.evolutions?.[id] ?? []).filter(([, , rule]) => {
    if (rule.k !== 'level') return false
    if (level < rule.level) return false
    if (rule.time && rule.time !== time) return false
    if (rule.friendship && affection < FRIENDSHIP_AFFECTION) return false
    if (rule.moveType && !moveTypes.includes(rule.moveType)) return false
    return true
  })
  // a more specific evolution wins (Eevee knowing a Fairy move becomes Sylveon, not Espeon)
  const best = fits.filter(([, , r]) => r.moveType).length ? fits.filter(([, , r]) => r.moveType) : fits
  return best.length ? result(pickOne(best, random)) : null
}

/** What species `id` becomes with evolution item `item`, or null: { to, name } (and `form`). */
export function itemEvolution(dexStats, id, item) {
  // Kubfu + Scroll of Waters → Rapid Strike Urshifu (a form; Scroll of Darkness: Single Strike)
  if (id === 891 && item === 'scroll-of-waters') return { to: 892, name: 'Urshifu', form: 10191, label: 'Rapid Strike Urshifu' }
  if (id === 891 && item === 'scroll-of-darkness') return { to: 892, name: 'Urshifu', label: 'Single Strike Urshifu' }
  return result((dexStats?.evolutions?.[id] ?? []).find(([, , rule]) => rule.k === 'item' && rule.item === item))
}

/** What species `id` becomes with a Link Cable (a trade evolution), or null: { to, name }. */
export function tradeEvolution(dexStats, id) {
  return result((dexStats?.evolutions?.[id] ?? []).find(([, , rule]) => rule.k === 'trade'))
}

/**
 * A regional form evolves into the same region's form when there is one (Alolan Rattata →
 * Alolan Raticate; Hisuian Growlithe → Hisuian Arcanine); otherwise into the usual Pokémon.
 * `evolution` = { to, name } (or null), `form` = the Pokémon's current form id (or null).
 */
export function withForm(dexStats, evolution, form) {
  if (!evolution || !form) return evolution
  const region = dexStats?.forms?.[form]?.[1]
  // a special form that isn't regional can't evolve: only the original Pikachu and Eevee evolve,
  // not Pikachu in a Cap, Cosplay Pikachu, Partner Pikachu / Eevee…
  if (!region) return null
  const next = regionalFormOf(dexStats, evolution.to, region)
  return next ? { ...evolution, form: next, name: `${REGION_ADJECTIVE[region]} ${evolution.name}` } : evolution
}
