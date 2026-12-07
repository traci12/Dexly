// The Seed of Mastery (Legends: Arceus): held by a Hisuian Pokémon — a Hisuian form (Hisuian
// Growlithe, Hisuian Typhlosion…) or a Pokémon first found in Hisui (Wyrdeer, Kleavor, Ursaluna,
// Basculegion, Sneasler, Overqwil, Enamorus) — it can use Strong Style (its move hits ×1.5) and
// Agile Style (its move hits ×0.75, but it goes first and moves twice that turn) in battle.
import { HISUI_SPECIES } from './pokeapi.js'

export const STRONG_STYLE = 1.5
export const AGILE_STYLE = 0.75

/** Can this Pokémon ({ id, form }) use the Seed of Mastery? */
export const masteryFits = (dexStats, p) => Boolean(p) && (HISUI_SPECIES.includes(p.id) || dexStats?.forms?.[p.form]?.[1] === 'hisui')
