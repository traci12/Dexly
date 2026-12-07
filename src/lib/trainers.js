import { encounterPool, rarityOf } from './adventure.js'
import { REGION_ADJECTIVE, regionalFormOf } from './dexStats.js'
import { gmaxOf } from './gmax.js'
import { MEGA_STONES, Z_CRYSTALS } from './held.js'
import { masteryFits } from './mastery.js'
import { formatName } from './pokeapi.js'
import { abilityList, wildAbilitySlot } from './abilities.js'

// Trainers you meet in the Adventure (the DexNav spots them). Each has a team of 3–6 Pokémon from
// the region, around your team's average level, and now and then holds what powers up a battle: a Mega
// Stone, Max Soup (Gigantamax), a Z-Crystal, a Tera Shard, or the Seed of Mastery (Hisuian
// Pokémon). Ace Trainers and Veterans are tougher: higher levels and more gimmicks.
// Beating a Trainer wins a lot of Poké Dollars (and nothing else).

export const TRAINER_CLASSES = [
  {
    id: 'youngster',
    title: 'Youngster',
    names: ['Joey', 'Ben', 'Timmy', 'Calvin', 'Mikey', 'Dan'],
    cap: '#2f80ed',
    shirt: '#ffd23f',
    pants: '#2b3a7a',
    hair: '#5a3a22',
    tough: 0,
  },
  {
    id: 'lass',
    title: 'Lass',
    names: ['Ann', 'Haley', 'Dana', 'Iris', 'Mia', 'Robin'],
    cap: null,
    bow: '#ff5aa0',
    shirt: '#ff8fb1',
    pants: '#3b0a10',
    hair: '#c45a2a',
    tough: 0,
  },
  {
    id: 'hiker',
    title: 'Hiker',
    names: ['Russ', 'Clark', 'Bruno', 'Daniel', 'Lenny'],
    cap: '#8a5a32',
    shirt: '#d9731a',
    pants: '#5a4a33',
    hair: '#3b2a1a',
    beard: true,
    tough: 1,
  },
  {
    id: 'ranger',
    title: 'Pokémon Ranger',
    names: ['Jaden', 'Sky', 'Nell', 'Owen', 'Rosa'],
    cap: '#3fa34d',
    shirt: '#e3350d',
    pants: '#2a2a2a',
    hair: '#2a1a10',
    tough: 1,
  },
  {
    id: 'ace',
    title: 'Ace Trainer',
    names: ['Mira', 'Kai', 'Rex', 'Lena', 'Sol', 'Vera'],
    cap: '#1aa08a',
    shirt: '#f4f4f4',
    pants: '#1d1b20',
    hair: '#2a3a8a',
    tough: 2,
  },
  {
    id: 'veteran',
    title: 'Veteran',
    names: ['Gus', 'Edna', 'Maxwell', 'Ruth', 'Hector'],
    cap: '#5a5a66',
    shirt: '#7a2a2a',
    pants: '#2a2a2a',
    hair: '#d8d8d8',
    beard: true,
    tough: 2,
  },
]

const pick = (list, random) => list[Math.floor(random() * list.length)]

// (a partner that never evolves meets every stage: Trainers' Pokémon can be fully evolved)
const ANY_STAGE = { id: 150, form: null }

/** What a Trainer's Pokémon holds: maybe a Mega Stone, Max Soup, a Z-Crystal, a Tera Shard, the Seed of Mastery. */
function heldFor(speciesId, form, types, dexStats, tough, random) {
  const held = []
  const chance = 0.18 + tough * 0.12
  const stones = form ? [] : MEGA_STONES.filter(([, , species]) => species === speciesId)
  if (stones.length && random() < chance + 0.1) held.push(pick(stones, random)[0])
  if (!held.length && gmaxOf({ id: speciesId, form }) && random() < chance) held.push('max-soup')
  const crystals = Object.entries(Z_CRYSTALS).filter(([, c]) => types.includes(c.zType))
  if (crystals.length && random() < chance) held.push(pick(crystals, random)[0])
  if (random() < chance)
    held.push(
      `${random() < 0.7 ? pick(types, random) : pick(['fire', 'water', 'grass', 'electric', 'dragon', 'fairy', 'steel', 'ghost'], random)}-tera-shard`,
    )
  if (masteryFits(dexStats, { id: speciesId, form }) && random() < 0.5) held.push('seed-of-mastery')
  return held
}

/**
 * A Trainer for `region`: { key, cls, title, name, team: [{ speciesId, form, shape, name, level, types, held, abilitySlot }] }.
 * `items`: the Pokédex list; `partner`: { level } — levels are around it (your team's average level).
 */
export function makeTrainer({ region, partner, items, dexStats, random = Math.random }) {
  const cls = pick(TRAINER_CLASSES, random)
  const size = 3 + Math.floor(random() * 4)
  const pool = encounterPool(region, ANY_STAGE, items, dexStats).filter(
    (item) => rarityOf(item.id, dexStats.species[item.id]) !== 'legendary',
  )
  const team = []
  let tries = 0
  while (team.length < size && pool.length && tries++ < 60) {
    const item = pick(pool, random)
    if (team.some((m) => m.speciesId === item.id)) continue // (one of each)
    const form = regionalFormOf(dexStats, item.id, region)
    const shape = form ?? item.id
    const types = dexStats.types[shape] ?? dexStats.types[item.id] ?? ['normal']
    const level = Math.max(1, Math.min(100, partner.level + Math.floor(random() * 5) - 2 + cls.tough * 2))
    team.push({
      speciesId: item.id,
      form,
      shape,
      name: form ? `${REGION_ADJECTIVE[region]} ${formatName(item.name)}` : formatName(item.name),
      level,
      types,
      held: heldFor(item.id, form, types, dexStats, cls.tough, random),
      abilitySlot: wildAbilitySlot(abilityList(dexStats, item.id, form), random),
    })
  }
  return {
    key: Math.floor(random() * 1e9),
    cls: cls.id,
    title: cls.title,
    name: `${cls.title} ${pick(cls.names, random)}`,
    team,
  }
}

/** Poké Dollars for beating a Trainer: a lot — more for bigger, stronger teams. */
export const trainerPrize = (trainer) => 10_000 + trainer.team.reduce((sum, m) => sum + m.level * 200, 0)
