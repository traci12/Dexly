import { maxMoveOf, GMAX_TURNS } from './gmax.js'
import { AGILE_STYLE, STRONG_STYLE } from './mastery.js'
import { ALREADY, INFLICTED, statusOf, typeImmune } from './conditions.js'
import { stabOf, teraMove, teraName } from './tera.js'
import { zMatches, zMoveFor } from './held.js'
import { multiplier } from './teamAnalysis.js'
import {
  ABSORB,
  ATE,
  attackBoost,
  contact,
  CONTACT_STATUS,
  defenseBoost,
  INTIMIDATE_PROOF,
  MOLD_BREAKER,
  priorityOf,
  sheerForce,
  STAT_GUARD,
  STATUS_IMMUNE,
} from './abilityEffects.js'

// Turn-by-turn battles in the Adventure.
//
// Each turn you pick one of your partner's moves (or Run) and the wild Pokémon picks one of its
// own. Who goes first: the move's priority, then Speed. Damage follows the games' formula:
// level, move power, Attack vs Defense for physical moves (Sp. Atk vs Sp. Def for special ones),
// same-type bonus ×1.5, type effectiveness, critical hits ×1.5 and a small random spread. Moves
// have accuracy and PP; stat moves (Growl, Tail Whip, Growth…) raise or lower stats by stages
// (−6…+6); some moves heal, drain, cause recoil or hit several times. Your bond with your partner
// changes its critical-hit rate and Speed, and in a bad mood it may not obey.

// Stats at a level, from base stats — the games' formulas (no natures). IVs (0–31) start at 0 in
// Dexly (Hyper Training with a Silver Bottle Cap makes one 31); EVs (0–252 a stat, 510 in all) come
// from training in the PC (lib/training.js). Every 4 EVs is +1 at Lv. 100.
export const statAt = (base, level, iv = 0, ev = 0) => Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + 5
export const hpAt = (base, level, iv = 0, ev = 0) => Math.floor(((2 * base + iv + Math.floor(ev / 4)) * level) / 100) + level + 10
// A legendary encounter (a trial, Arceus, a Noble, a roamer, a legendary found with the DexNav)
// battles at its best: IVs 31 and EVs 252 in every stat. Caught, it's like any other Pokémon —
// 0 IVs and 0 EVs (they're never carried over: lib/partner.js addCaught).
export const LEGEND_TRAINING = { ivs: [31, 31, 31, 31, 31, 31], evs: [252, 252, 252, 252, 252, 252] }
// a fighter's five battle stats from base stats (its form's), with its IVs and EVs
const statLine = (stats, f) => {
  const at = (i) => statAt(stats[i], f.level, f.ivs?.[i] ?? 0, f.evs?.[i] ?? 0)
  return { attack: at(1), defense: at(2), 'special-attack': at(3), 'special-defense': at(4), speed: at(5) * f.speedMod }
}

// Live friend battles (like real-world link battles): every Pokémon at Lv. 50 with its best stats —
// IVs 31 and EVs 252 in every stat, a neutral nature. At Lv. 50 that's its base stat + 52 (HP: + 107),
// which is the formula above with 47 added to each base stat.
export const PVP_LEVEL = 50
const MAX_BONUS = 47
/** A battle spec (as createBattle takes) at Lv. 50 with max stats — its other forms' stats too. */
export function maxOut(spec) {
  const up = (stats) => (Array.isArray(stats) ? stats.map((v) => v + MAX_BONUS) : stats)
  const form = (f) => (f?.stats ? { ...f, stats: up(f.stats) } : f)
  return {
    ...spec,
    level: PVP_LEVEL,
    stats: up(spec.stats),
    mega: form(spec.mega),
    megas: spec.megas?.map(form) ?? spec.megas,
    bond: form(spec.bond),
    shift: form(spec.shift),
    tera: form(spec.tera),
    display: spec.display ? { ...spec.display, level: PVP_LEVEL } : spec.display,
    // (already at their best: training doesn't count on top)
    ivs: null,
    evs: null,
  }
}

// A live battle is played by the host (its side is 'partner'); the other player sees it the other
// way round: their side as 'partner'.
const SIDE = { partner: 'wild', wild: 'partner' }
/** One event from the other side: 'partner' ↔ 'wild' (hpPartner ↔ hpWild…). */
export function flipEvent(event) {
  const out = {}
  for (const [key, value] of Object.entries(event)) {
    const k = key.endsWith('Partner') ? `${key.slice(0, -7)}Wild` : key.endsWith('Wild') ? `${key.slice(0, -4)}Partner` : key
    out[k] = typeof value === 'string' && SIDE[value] ? SIDE[value] : value
  }
  return out
}
/** A live battle from the other side: their Pokémon are 'me', yours the foe. */
export function flipBattle(b) {
  return {
    ...b,
    me: b.foeParty[b.foeIndex],
    foe: b.myParty[b.myIndex],
    myParty: b.foeParty,
    foeParty: b.myParty,
    myIndex: b.foeIndex,
    foeIndex: b.myIndex,
    used: { partner: b.used?.wild ?? {}, wild: b.used?.partner ?? {} },
    needSwitch: Boolean(b.foeNeedSwitch),
    foeNeedSwitch: Boolean(b.needSwitch),
    over: b.over === 'won' ? 'lost' : b.over === 'lost' ? 'won' : b.over,
    trainer: { ...b.trainer, name: b.pvp.host },
    pvp: { host: b.pvp.guest, guest: b.pvp.host },
  }
}

export const STAT_NAMES = {
  attack: 'Attack',
  defense: 'Defense',
  'special-attack': 'Sp. Atk',
  'special-defense': 'Sp. Def',
  speed: 'Speed',
  accuracy: 'accuracy',
  evasion: 'evasiveness',
}

const stageMult = (s) => (s >= 0 ? (2 + s) / 2 : 2 / (2 - s))
const accuracyMult = (s) => (s >= 0 ? (3 + s) / 3 : 3 / (3 - s))

// Moves that only work on the user's first turn in battle
const FIRST_TURN_ONLY = new Set(['fake-out', 'first-impression', 'mat-block'])

const STRUGGLE = {
  id: 'struggle',
  name: 'Struggle',
  type: null, // typeless
  category: 'physical',
  power: 50,
  accuracy: null,
  pp: 1,
  priority: 0,
  effect: 'damage',
  statChanges: [],
  statChance: 0,
  drain: -25,
  healing: 0,
  critRate: 0,
}

function fighter({ name, lower, species, level, types, stats, moves, speed = 1, crit = 0.04, captureRate = 45, item = null, mega = null, megas = null, items = null, stackAll = false, display = null, bond = null, gmax = null, tera = null, isTerapagos = false, shift = null, mastery = false, ability = null, chainBoost = null, ivs = null, evs = null }) {
  const hp = hpAt(stats[0], level, ivs?.[0] ?? 0, evs?.[0] ?? 0)
  return {
    name,
    lower: lower ?? name,
    species: species ?? name,
    captureRate,
    level,
    types,
    hp,
    maxHp: hp,
    crit,
    ivs, // its IVs and EVs: [hp, atk, def, sp. atk, sp. def, speed], or null (all 0)
    evs,
    stats: statLine(stats, { level, ivs, evs, speedMod: speed }),
    stages: { attack: 0, defense: 0, 'special-attack': 0, 'special-defense': 0, speed: 0, accuracy: 0, evasion: 0, ...(chainBoost ?? {}) },
    display, // (team battles) what the screen shows for it: { id, speciesId, name, level, shiny, types… }
    // DexNav chain: stat boosts from knock-outs (Moxie, Beast Boost…) carried from battle to battle
    chainBoost: { ...(chainBoost ?? {}) },
    moves: moves.map((m) => ({ ...m, ppLeft: m.pp })),
    speedMod: speed,
    // its held items' details (lib/held.js; up to 6), all working at once
    items: (items ?? (item ? [item] : [])).filter(Boolean),
    used: [], // ids of held items used up (a berry, a Focus Sash)
    megas: megas ?? (mega ? [mega] : []), // the Mega Evolutions it can choose (Mega X / Y): { id, name, types, stats, stone }
    mega: null, // the one it Mega Evolved into
    megaUsed: false,
    // Experimentchu: every gimmick at once — Mega Evolve and Dynamax together, Plus Moves for Z- and Max Moves
    stackAll,
    zUsed: false,
    bond, // Battle Bond: { id, name, stats } of the form it becomes (Ash-Greninja), or null
    bonded: false,
    gmax, // its Gigantamax (lib/gmax.js: { id, move, type, fx }) when it holds Max Soup, or null — it can
    // Gigantamax once per battle
    dynamax: null, // { turns } left while Gigantamaxed
    gmaxUsed: false,
    critBoost: 1,
    protecting: false, // Max Guard this turn
    tera, // its Tera Shard's { type, formId, stats } (lib/tera.js), or null
    teraUsed: false,
    terastal: null, // its Tera Type once Terastallized
    origTypes: null, // its types before it Terastallized
    isTerapagos,
    ability, // its ability (PokéAPI name, e.g. 'static'), or null — see lib/abilityEffects.js
    status: null, // brn / psn / tox / par / slp / frz (lib/conditions.js)
    sleepTurns: 0,
    toxicN: 0,
    confused: 0, // turns of confusion left
    flinch: false,
    mastery, // holds the Seed of Mastery (a Hisuian Pokémon): it can use Strong and Agile Style
    style: null, // 'strong' / 'agile' this turn
    agileBonus: false, // after an Agile Style move: its second move comes next, before the foe
    shift, // Tera Shift (Terapagos's ability): { id, name, stats } of its Terastal Form, or null
    burning: 0, // turns left of a G-Max Move's lingering damage (G-Max Wildfire…)
    burnBy: null,
  }
}

// its held items: one with this effect (not used up), whether it has one, and its Z-Crystal
const itemWith = (f, eff) => f.items.find((i) => i.effect === eff && !f.used.includes(i.id)) ?? null
const has = (f, eff) => Boolean(itemWith(f, eff))
export const zCrystalOf = (f) => f.items.find((i) => i.zType) ?? null

/**
 * Start a battle. `partner` and `wild` are { name, level, types, stats: [6 base stats], moves }
 * (moves from lib/moves.js); the partner may also have `item` (its held item) and `mega` (its
 * Mega Evolution, when it holds the right Mega Stone). `mods` from battleMods() in partner.js.
 */
export function createBattle({ partner, wild, chart, mods = {}, team = null, trainer = null, pvp = null }) {
  // a Trainer battle: your team (partner first, with its bond's mods) against the Trainer's
  // (`pvp`: a live battle with a friend — { host, guest } names; both sides are "Name’s Pokémon")
  if (trainer) {
    const own = (spec) => (pvp ? { ...spec, species: spec.name, name: `${pvp.host}’s ${spec.name}`, lower: `${pvp.host}’s ${spec.name}` } : spec)
    const myParty = team.map((spec, i) => fighter(i === 0 ? { ...own(spec), speed: mods.speed ?? 1, crit: mods.crit ?? 0.04 } : own(spec)))
    // (a legendary's trial or Arceus's Hall of Origin: no Trainer — "the wild Dialga", not "Dialga’s Dialga")
    const wildFoes = Boolean(trainer.trial || trainer.origin)
    const foeParty = trainer.team.map((spec) =>
      wildFoes
        ? fighter({ ...spec, species: spec.name, name: `The wild ${spec.name}`, lower: `the wild ${spec.name}` })
        : fighter({ ...spec, species: spec.name, name: `${trainer.name}’s ${spec.name}`, lower: `${trainer.name}’s ${spec.name}` }),
    )
    return {
      me: myParty[0],
      foe: foeParty[0],
      myParty,
      foeParty,
      myIndex: 0,
      foeIndex: 0,
      // (shiftText / shiftTexts: a legendary's trial — what's said as its next form comes in)
      trainer: { name: trainer.name, title: trainer.title, shiftText: trainer.shiftText ?? null, shiftTexts: trainer.shiftTexts ?? null, allies: trainer.allies ?? null },
      used: { partner: {}, wild: {} }, // each side Mega Evolves, Gigantamaxes, uses a Z-Move and Terastallizes once
      chart,
      disobey: mods.disobey ?? 0,
      runs: 0,
      turn: 0,
      needSwitch: false, // your Pokémon fainted: choose the next one
      foeNeedSwitch: false, // (a live battle) theirs fainted: they choose their next one
      pvp,
      over: null,
    }
  }
  const me = fighter({ ...partner, speed: mods.speed ?? 1, crit: mods.crit ?? 0.04 })
  const foe = fighter({ ...wild, species: wild.name, name: `The wild ${wild.name}`, lower: `the wild ${wild.name}` })
  return {
    me,
    foe,
    myParty: [me],
    foeParty: [foe],
    myIndex: 0,
    foeIndex: 0,
    trainer: null,
    used: { partner: {}, wild: {} },
    chart,
    disobey: mods.disobey ?? 0,
    runs: 0,
    turn: 0,
    needSwitch: false,
    over: null, // 'won' | 'lost' | 'ran' | 'caught'
  }
}

/** The Pokémon in a party that can still fight (their indexes). */
export const ableIn = (party) => party.map((f, i) => (f.hp > 0 ? i : -1)).filter((i) => i >= 0)

/** What an AI Trainer does with its Pokémon's gimmicks this turn (Mega, Gigantamax, Tera, Z, Style). */
function trainerPlan(battle, move, random) {
  const { foe } = battle
  const used = battle.used.wild
  const plan = {}
  if (foe.megas.length && !foe.megaUsed && !used.mega && !foe.gmaxUsed) plan.mega = Math.floor(random() * foe.megas.length)
  else if (foe.gmax && !used.gmax && !foe.dynamax && !foe.megaUsed && random() < 0.6) plan.gmax = true
  if (foe.tera && !used.tera && !foe.teraUsed && random() < 0.4) plan.tera = true
  if (!used.z && zMatches(zCrystalOf(foe), move) && random() < 0.7) plan.z = true
  if (foe.mastery && random() < 0.35) plan.style = 'strong'
  return plan
}

/**
 * Tera Shift (Terapagos's ability): as it comes into battle it transforms into its Terastal Form —
 * that form's stats (HP stays as it is) — and stays in it for the rest of the battle. Changes `f`;
 * returns the event (`by`: 'partner' or 'wild'), or null.
 */
function shiftIn(f, by, foe) {
  if (!f.shift || f.shifted) return null
  const stats = f.shift.stats
  f.shifted = true
  // (a held item's form change can change its types too: Shaymin's Sky Forme is Grass/Flying)
  if (f.shift.types) f.types = f.shift.types
  f.stats = statLine(stats, f)
  return {
    by,
    kind: 'shift',
    formId: f.shift.id,
    // (Tera Shift is an ability; a held item's form change isn't)
    ...(f.shift.item ? { fx: 'form' } : { ability: 'tera-shift', abilityOn: by }),
    m: 1,
    crit: false,
    hpPartner: hpPct(by === 'partner' ? f : foe),
    hpWild: hpPct(by === 'partner' ? foe : f),
    faint: null,
    text: f.shift.text ?? `${f.name}’s Tera Shift! ${f.name} transformed into its ${f.shift.name}!`,
  }
}

/**
 * Tera Shift for the Pokémon that start a battle (yours, and a Trainer's Terapagos).
 * Returns { battle, events } like resolveTurn.
 */
export function teraShift(state) {
  if (!state.me.shift && !state.foe.shift) return { battle: state, events: [] }
  const me = structuredClone(state.me)
  const foe = structuredClone(state.foe)
  const events = [shiftIn(me, 'partner', foe), shiftIn(foe, 'wild', me)].filter(Boolean)
  const mine = state.myIndex ?? 0
  const theirs = state.foeIndex ?? 0
  const battle = {
    ...state,
    me,
    foe,
    myParty: (state.myParty ?? [state.me]).map((f, i) => (i === mine ? me : f)),
    foeParty: (state.foeParty ?? [state.foe]).map((f, i) => (i === theirs ? foe : f)),
  }
  return { battle, events }
}

/** As a battle starts: abilities that work right away (Intimidate, Pressure…). Returns { battle, events }. */
export const enterBattle = (state, random = Math.random) => resolveTurn(state, { enter: true }, random)

/**
 * Experimentchu's Z-Move while it's Dynamaxed: Stoked Sparksurfer becomes Max Stoked Sparksurfer —
 * Alolan Raichu surfing a giant wave of lightning (stronger, still paralyzes). Other Z-Moves get "Max".
 */
export const maxZMove = (move) =>
  move.name === 'Stoked Sparksurfer'
    ? { ...move, name: 'Max Stoked Sparksurfer', power: 210, maxZ: true }
    : { ...move, name: `Max ${move.name}`, power: Math.round(move.power * 1.2), maxZ: true }

// Abilities that raise a stat when it knocks a Pokémon out ('best': its highest stat)
export const KO_BOOST = {
  moxie: 'attack',
  'chilling-neigh': 'attack',
  'as-one-glastrier': 'attack',
  'grim-neigh': 'special-attack',
  'as-one-spectrier': 'special-attack',
  'soul-heart': 'special-attack',
  'beast-boost': 'best',
}

/** A Mega Evolved Pokémon's Plus Moves hit this much harder. */
export const PLUS_BOOST = 1.3

export const hpPct = (f) => Math.max(0, Math.round((f.hp / f.maxHp) * 100))

/**
 * The Pokémon League without healing: how your team stands after a battle — { [uid]: { hp (0–1),
 * status } } — to carry into the next one (carryOver).
 */
export const teamCondition = (battle) =>
  Object.fromEntries(
    battle.myParty.filter((f) => f.display?.uid).map((f) => [f.display.uid, { hp: f.hp / f.maxHp, status: f.hp > 0 ? (f.status ?? null) : null }]),
  )

/** Start a Trainer battle with your team as it was (teamCondition): its HP, who fainted, status. */
export function carryOver(battle, saved) {
  if (!saved) return battle
  const myParty = battle.myParty.map((f) => {
    const was = saved[f.display?.uid]
    return was ? { ...f, hp: Math.max(0, Math.round(f.maxHp * was.hp)), status: was.status ?? null } : f
  })
  // the first one still standing leads
  const lead = Math.max(0, myParty.findIndex((f) => f.hp > 0))
  return { ...battle, myParty, myIndex: lead, me: myParty[lead] }
}
// After its Z-Move, a Pokémon's Z-Power stays with it for the rest of the battle: all its stats ×1.25
export const Z_BOOST = 1.25
const zMult = (f) => (f.zBoost ? Z_BOOST : 1)
// (paralysis halves Speed; Quick Feet: ×1.5 with a status instead)
const speedOf = (f) =>
  f.stats.speed * zMult(f) * stageMult(f.stages.speed) * (f.ability === 'quick-feet' && f.status ? 1.5 : f.status === 'par' ? 0.5 : 1)

/** How well a move hits a Pokémon of these types (1 when the type chart isn't loaded). */
export function effectiveness(chart, move, types) {
  if (!move.type || move.category === 'status' || !move.power) return 1
  if (move.type === 'stellar') return 1 // Stellar moves hit everything normally
  return chart ? multiplier(chart, move.type, types) : 1
}

// Attacks that change the user's own stats (Flame Charge, Close Combat…); PokéAPI calls the
// category "damage+raise".
const changesUser = (move) => /^damage.raise$/.test(move.effect ?? '')
const SELF_TARGETS = new Set(['user', 'users-field', 'user-and-allies', 'user-or-ally'])
const selfTargeted = (move) => changesUser(move) || SELF_TARGETS.has(move.target)

function stageText(target, stat, change, applied) {
  const label = STAT_NAMES[stat] ?? stat
  if (applied === 0) return `${target.name}’s ${label} won’t go any ${change > 0 ? 'higher' : 'lower'}!`
  const size = Math.abs(applied)
  if (applied > 0) return `${target.name}’s ${label} ${size >= 3 ? 'rose drastically' : size === 2 ? 'rose sharply' : 'rose'}!`
  return `${target.name}’s ${label} ${size >= 3 ? 'severely fell' : size === 2 ? 'harshly fell' : 'fell'}!`
}

/**
 * What the wild Pokémon does: a random move, likelier an attack that works well (and never a
 * stat move that can't do anything more).
 */
export function chooseWildMove(battle, random = Math.random) {
  const { foe, me, chart } = battle
  const options = foe.moves.filter((m) => m.ppLeft > 0)
  if (!options.length) return -1
  const weights = options.map((m) => {
    if (FIRST_TURN_ONLY.has(m.id) && foe.acted) return 0
    // (its ability would soak it up: Levitate, Volt Absorb, Flash Fire…)
    if (ABSORB[me.ability]?.type === m.type && (m.category !== 'status' || me.ability !== 'levitate')) return 0.05
    if (m.category !== 'status' && m.power) {
      const eff = effectiveness(chart, m, me.types)
      if (me.ability === 'wonder-guard' && eff < 2) return 0.05
      return eff === 0 ? 0.05 : 3 * (eff >= 2 ? 1.6 : eff < 1 ? 0.6 : 1)
    }
    if (m.healing) return foe.hp / foe.maxHp < 0.5 ? 2 : 0
    // a status move: only worth it when it can stick
    const status = statusOf(m)
    if (status && STATUS_IMMUNE[me.ability]?.includes(status)) return 0
    if (status === 'confusion') return me.confused ? 0 : 0.9
    if (status) return me.status || typeImmune(status, me.types) ? 0 : 1.1
    const target = selfTargeted(m) ? foe : me
    const useful = m.statChanges.some(({ stat, change }) => Math.abs(target.stages[stat] + Math.sign(change)) <= 6)
    return useful ? 0.8 : 0
  })
  const total = weights.reduce((a, b) => a + b, 0)
  if (total <= 0) return foe.moves.indexOf(options.find((m) => !FIRST_TURN_ONLY.has(m.id)) ?? options[0])
  let pick = random() * total
  for (let i = 0; i < options.length; i++) {
    pick -= weights[i]
    if (pick <= 0) return foe.moves.indexOf(options[i])
  }
  return foe.moves.indexOf(options[options.length - 1])
}

/**
 * Play one turn. `action` is { move: index }, { item: { name, heal } }, { ball: { name, bonus } }
 * or { run: true }. Returns the next battle state and
 * the events to show, in order: { by, kind, text, m, crit, moveType, hpPartner, hpWild, faint }.
 * kind: 'move' (a hit), 'miss', 'skip', 'stat-up', 'stat-down', 'heal', 'info', 'faint', 'ran'.
 */
export function resolveTurn(state, action, random = Math.random) {
  const myParty = structuredClone(state.myParty ?? [state.me])
  const foeParty = structuredClone(state.foeParty ?? [state.foe])
  const battle = {
    ...state,
    myParty,
    foeParty,
    myIndex: state.myIndex ?? 0,
    foeIndex: state.foeIndex ?? 0,
    used: structuredClone(state.used ?? { partner: {}, wild: {} }),
    turn: state.turn + 1,
  }
  // (the Pokémon fighting now — they change when one switches in)
  let me = (battle.me = myParty[battle.myIndex])
  let foe = (battle.foe = foeParty[battle.foeIndex])
  const { chart } = battle
  const trainerBattle = Boolean(battle.trainer)
  const events = []
  const push = (event) =>
    events.push({ m: 1, crit: false, hpPartner: hpPct(me), hpWild: hpPct(foe), faint: null, statusPartner: me.status, statusWild: foe.status, ...event })
  // abilities: which side a Pokémon is on, the ability pop-up it shows, and a message with it
  const sideOf = (f) => (f === me ? 'partner' : 'wild')
  const otherOf = (f) => (f === me ? foe : me)
  const tag = (f) => ({ ability: f.ability, abilityOn: sideOf(f) })
  const announce = (f, text, extra = {}) => push({ by: sideOf(f), kind: 'ability', text, ...tag(f), ...extra })
  // Mold Breaker (and Teravolt, Turboblaze) ignores abilities that would stop its moves
  const defAbility = (target, user) => (MOLD_BREAKER.has(user.ability) ? null : target.ability)

  // As the battle starts: abilities that work right away (Intimidate, Pressure…), faster first
  if (action.enter) {
    battle.turn = state.turn
    // stats still raised from earlier knock-outs in the DexNav chain (Moxie…)
    const carried = Object.entries(me.chainBoost).filter(([, n]) => n > 0)
    if (carried.length) {
      push({
        by: 'partner',
        kind: 'stat-up',
        statOn: 'partner',
        text: `${me.name}’s ${carried.map(([stat, n]) => `${STAT_NAMES[stat]} +${n}`).join(', ')} carried over from the chain!`,
        ...(KO_BOOST[me.ability] ? tag(me) : {}),
      })
    }
    for (const f of speedOf(foe) > speedOf(me) ? [foe, me] : [me, foe]) entryAbility(f)
    return { battle, events }
  }

  // A live battle with a friend: both players chose (action.foe: theirs) — see pvpTurn
  if (battle.pvp) return pvpTurn()

  const wildIndex = chooseWildMove(battle, random)
  const wildMove = wildIndex >= 0 ? foe.moves[wildIndex] : { ...STRUGGLE }
  // Agile Style's second move (or whatever you do instead): it goes first, without a style
  const bonus = me.agileBonus
  me.agileBonus = false

  // Trainer battles: send in another of your Pokémon (after one fainted, it's free; otherwise it
  // takes your turn and the Trainer's Pokémon moves)
  if (action.switchTo !== undefined) {
    const forced = battle.needSwitch
    switchIn('partner', action.switchTo)
    battle.needSwitch = false
    if (forced) return { battle, events }
    act('wild', foeMove(wildMove))
    endOfTurn()
    afterTurn()
    return { battle, events }
  }

  // Run away: always works if your partner is faster; otherwise it gets likelier each try.
  // (Not from a Trainer battle.)
  if (action.run && trainerBattle) {
    push({ by: 'partner', kind: 'info', text: 'No! There’s no running from a Trainer battle!' })
    return { battle, events }
  }
  if (action.run) {
    battle.runs += 1
    if (me.ability === 'run-away' || speedOf(me) >= speedOf(foe) || random() < 0.35 + 0.2 * battle.runs) {
      battle.over = 'ran'
      push({ by: 'partner', kind: 'ran', text: 'Got away safely!' })
      return { battle, events }
    }
    push({ by: 'partner', kind: 'info', text: 'Can’t escape!' })
    act('wild', wildMove)
    endOfTurn()
    return { battle, events }
  }

  // Throw a Poké Ball (it takes your turn). The games' formula: the lower the wild Pokémon's HP,
  // its species' capture rate and the ball decide the odds; each of 4 checks is a shake —
  // pass all 4 and it's caught. Low-level Pokémon are easier (×3 at Lv. 3, fading out by Lv. 13).
  if (action.ball) {
    push({ by: 'partner', kind: 'throw', text: `You threw a ${action.ball.name}!` })
    const lowLevel = foe.level < 13 ? (36 - 2 * foe.level) / 10 : 1
    // asleep or frozen ×2.5; paralyzed, burned or poisoned ×1.5
    const statusBonus = foe.status === 'slp' || foe.status === 'frz' ? 2.5 : foe.status ? 1.5 : 1
    const a = ((3 * foe.maxHp - 2 * foe.hp) * foe.captureRate * action.ball.bonus * lowLevel * statusBonus) / (3 * foe.maxHp)
    const shakeChance = Math.min(1, a / 255) ** 0.25
    // (the Master Ball never fails)
    let checks = action.ball.master ? 4 : 0
    while (checks < 4 && random() < shakeChance) checks += 1
    for (let i = 1; i <= Math.min(3, checks); i++) push({ by: 'partner', kind: 'shake', shake: i, text: `${'…'.repeat(i)}` })
    if (checks >= 4) {
      battle.over = 'caught'
      push({ by: 'partner', kind: 'caught', text: `Gotcha! ${foe.species} was caught!` })
      return { battle, events }
    }
    const escapes = ['Oh no! The Pokémon broke free!', 'Aww! It appeared to be caught!', 'Aargh! Almost had it!', 'Gah! It was so close, too!']
    push({ by: 'partner', kind: 'escape', text: escapes[checks] })
    act('wild', wildMove)
    endOfTurn()
    return { battle, events }
  }

  // Use an item from the Bag (a Potion): it takes your turn, then the wild Pokémon moves.
  if (action.item) {
    const target = action.item.revive ? battle.myParty[action.target] : null
    if (target) {
      // a Revive / Max Revive: a fainted Pokémon on your team is back (half / all its HP)
      if (target.hp <= 0) {
        target.hp = Math.max(1, Math.floor(target.maxHp * action.item.revive))
        target.status = null
        target.sleepTurns = 0
        target.confused = 0
        push({ by: 'partner', kind: 'heal', revived: action.target, text: `You used a ${action.item.name}! ${target.name} was revived!` })
      } else push({ by: 'partner', kind: 'info', text: `You used a ${action.item.name}… but it had no effect.` })
    } else if (action.item.cures && !action.item.heal) {
      // status medicine (Full Heal, Antidote…)
      const cured = action.item.cures.includes(me.status) ? me.status : null
      const unconfused = action.item.cures.includes('confusion') && me.confused > 0
      if (cured) me.status = null
      if (cured === 'slp') me.sleepTurns = 0
      if (unconfused) me.confused = 0
      push({
        by: 'partner',
        kind: 'cure',
        statusOn: 'partner',
        text: `You used a ${action.item.name}! ${cured || unconfused ? `${me.name} is cured!` : 'But it had no effect…'}`,
      })
    } else {
      const before = me.hp
      me.hp = Math.min(me.maxHp, me.hp + action.item.heal)
      // (a Full Restore cures it too)
      const cured = action.item.cures?.includes(me.status) ? me.status : null
      const unconfused = action.item.cures?.includes('confusion') && me.confused > 0
      if (cured) me.status = null
      if (cured === 'slp') me.sleepTurns = 0
      if (unconfused) me.confused = 0
      push({
        by: 'partner',
        kind: 'heal',
        ...(cured || unconfused ? { statusOn: 'partner' } : {}),
        text: `You used a ${action.item.name}! ${me.name} got back ${me.hp - before} HP!${cured || unconfused ? ` ${me.name} is cured!` : ''}`,
      })
    }
    act('wild', foeMove(wildMove))
    endOfTurn()
    afterTurn()
    return { battle, events }
  }

  let myMove = me.moves[action.move]?.ppLeft > 0 ? me.moves[action.move] : me.moves.some((m) => m.ppLeft > 0) ? me.moves.find((m) => m.ppLeft > 0) : { ...STRUGGLE }
  if (myMove.id === 'struggle') push({ by: 'partner', kind: 'info', text: `${me.name} has no moves left!` })

  me.protecting = false
  foe.protecting = false
  myMove = gimmicks('partner', me, action, myMove)
  // a Trainer's Pokémon uses its gimmicks too
  const foeAction = foeMove(wildMove)

  // Quick Claw: now and then it goes first (among moves of the same priority)
  // (Prankster, Gale Wings and Triage give some moves priority)
  const myPriority = priorityOf(me, myMove)
  const wildPriority = priorityOf(foe, wildMove)
  const quick = myPriority === wildPriority && has(me, 'quick-claw') && random() < 0.2
  if (quick) push({ by: 'partner', kind: 'info', text: `${me.name}’s Quick Claw let it move first!` })
  const myFirst =
    myPriority !== wildPriority
      ? myPriority > wildPriority
      : quick || speedOf(me) !== speedOf(foe)
        ? quick || speedOf(me) > speedOf(foe)
        : random() < 0.5
  // Strong / Agile Style (Seed of Mastery, like Legends: Arceus): Strong hits harder, but leaves
  // an opening — the foe then attacks twice in a row; Agile hits softer, but your partner gets
  // two moves in a row (this one, then another you choose) before the foe can act
  me.style =
    me.mastery && !bonus && action.move !== undefined ? (action.style ?? null) : null
  if (me.style) {
    push({
      by: 'partner',
      kind: 'style',
      style: me.style,
      text: me.style === 'strong' ? `${me.name} readies a Strong Style move!` : `${me.name} readies an Agile Style move!`,
    })
  }
  const order =
    me.style === 'agile'
      ? [['partner', myMove]] // (the foe waits: you choose your second move next)
      : bonus
        ? [['partner', myMove], ['wild', wildMove]]
        : me.style === 'strong'
        ? [['partner', myMove], ['wild', wildMove], ['wild', null, 'again']]
        : myFirst
        ? [['partner', myMove], ['wild', wildMove]]
        : [['wild', wildMove], ['partner', myMove]]
  for (const [by, chosen, again] of order) {
    if (battle.over || me.hp <= 0 || foe.hp <= 0) break
    let move = chosen
    if (again && by === 'wild') {
      // after a Strong Style move: the foe takes the opening and attacks again
      if (foe.hp <= 0) continue
      const next = chooseWildMove(battle, random)
      move = next >= 0 ? foe.moves[next] : { ...STRUGGLE }
      push({ by: 'wild', kind: 'info', text: `${foe.name} takes the opening after the Strong Style move — it attacks again!` })
    }
    act(by, by === 'wild' && !again ? foeAction : move)
  }
  if (me.style === 'agile' && !battle.over && foe.hp > 0) {
    // Agile Style: the foe doesn't get to act — choose your second move
    me.style = null
    me.agileBonus = true
    push({ by: 'partner', kind: 'info', text: `${me.name} is quick on its feet — it can move again before ${foe.name.replace(/^The /, 'the ')}!` })
    return { battle, events }
  }
  me.style = null
  endOfTurn()
  // Gigantamax lasts for 3 of its moves
  if (me.dynamax && action.move !== undefined && !battle.over) {
    me.dynamax.turns -= 1
    if (me.dynamax.turns <= 0) {
      me.dynamax = null
      // (its Dynamax HP stays till the end of the battle)
      push({ by: 'partner', kind: 'gmax-end', formId: me.megaUsed ? me.mega.id : null, text: `${me.name} returned to its normal size — but its Dynamax HP stays!` })
    }
  }
  // (a Trainer's Gigantamaxed Pokémon too)
  if (trainerBattle && foe.dynamax && !battle.over && foe.hp > 0) {
    foe.dynamax.turns -= 1
    if (foe.dynamax.turns <= 0) {
      foe.dynamax = null
      push({ by: 'wild', kind: 'gmax-end', formId: foe.megaUsed ? foe.mega.id : null, text: `${foe.name} returned to its normal size — but its Dynamax HP stays!` })
    }
  }
  afterTurn()
  return { battle, events }

  // A live battle's turn. Both players chose at the same time: `action` (the host's) and
  // `action.foe` (the other player's) — { move: index, mega, z, gmax, tera } or { switchTo }.
  // Switching goes first; then the moves, by priority, then Speed (a tie: a coin flip), like the
  // games. After a knock-out, the next turn is just sending in the next Pokémon (whoever lost one).
  function pvpTurn() {
    const theirs = action.foe ?? {}
    const pick = (party, index) => (party[index]?.hp > 0 ? index : ableIn(party)[0])
    if (battle.needSwitch || battle.foeNeedSwitch) {
      const mine = battle.needSwitch ? pick(battle.myParty, action.switchTo) : undefined
      const their = battle.foeNeedSwitch ? pick(battle.foeParty, theirs.switchTo) : undefined
      battle.needSwitch = false
      battle.foeNeedSwitch = false
      if (mine !== undefined) switchIn('partner', mine)
      if (their !== undefined) switchIn('wild', their)
      // (both came in together: the first one's ability works now that the other is here)
      if (mine !== undefined && their !== undefined) entryAbility(me)
      return { battle, events }
    }
    me.protecting = false
    foe.protecting = false
    const switching = [
      ['partner', action, battle.myParty, battle.myIndex],
      ['wild', theirs, battle.foeParty, battle.foeIndex],
    ].filter(([, a, party, now]) => a.switchTo !== undefined && a.switchTo !== now && party[a.switchTo]?.hp > 0)
    if (switching.length === 2 && speedOf(foe) > speedOf(me)) switching.reverse()
    for (const [by, a] of switching) switchIn(by, a.switchTo)
    const switched = new Set(switching.map(([by]) => by))
    const movesOf = (f) => f.moves.find((m) => m.ppLeft > 0)
    const chosen = []
    for (const [by, f, a] of [
      ['partner', me, action],
      ['wild', foe, theirs],
    ]) {
      if (switched.has(by) || a.switchTo !== undefined) continue
      let move = f.moves[a.move]?.ppLeft > 0 ? f.moves[a.move] : (movesOf(f) ?? { ...STRUGGLE })
      if (move.id === 'struggle') push({ by, kind: 'info', text: `${f.name} has no moves left!` })
      move = gimmicks(by, f, a, move)
      chosen.push([by, move])
    }
    if (chosen.length === 2) {
      const [mine, their] = chosen
      const myPriority = priorityOf(me, mine[1])
      const theirPriority = priorityOf(foe, their[1])
      const same = myPriority === theirPriority
      const quickMe = same && has(me, 'quick-claw') && random() < 0.2
      const quickFoe = same && !quickMe && has(foe, 'quick-claw') && random() < 0.2
      if (quickMe || quickFoe) push({ by: quickMe ? 'partner' : 'wild', kind: 'info', text: `${(quickMe ? me : foe).name}’s Quick Claw let it move first!` })
      const meFirst = !same
        ? myPriority > theirPriority
        : quickMe || quickFoe
          ? quickMe
          : speedOf(me) !== speedOf(foe)
            ? speedOf(me) > speedOf(foe)
            : random() < 0.5
      if (!meFirst) chosen.reverse()
    }
    for (const [by, move] of chosen) {
      if (battle.over || me.hp <= 0 || foe.hp <= 0) break
      act(by, move)
    }
    endOfTurn()
    // Gigantamax lasts for 3 of its moves
    for (const [f, by, a] of [
      [me, 'partner', action],
      [foe, 'wild', theirs],
    ]) {
      if (!f.dynamax || a.move === undefined || battle.over || f.hp <= 0) continue
      f.dynamax.turns -= 1
      if (f.dynamax.turns > 0) continue
      f.dynamax = null
      push({ by, kind: 'gmax-end', formId: f.megaUsed ? f.mega.id : null, text: `${f.name} returned to its normal size — but its Dynamax HP stays!` })
    }
    if (!battle.over) {
      if (me.hp <= 0 && ableIn(battle.myParty).length) battle.needSwitch = true
      if (foe.hp <= 0 && ableIn(battle.foeParty).length) battle.foeNeedSwitch = true
    }
    return { battle, events }
  }

  // A Trainer's Pokémon's move this turn, after its gimmicks (Mega, Gigantamax, Tera, Z, Strong Style)
  function foeMove(move) {
    if (!trainerBattle || foe.hp <= 0) return move
    const plan = trainerPlan(battle, move, random)
    foe.style = plan.style ?? null
    if (foe.style) push({ by: 'wild', kind: 'info', text: `${foe.name} readies a Strong Style move!` })
    return gimmicks('wild', foe, plan, move)
  }

  // Mega Evolution, Gigantamax, Terastallizing and a Z-Move for `f` (on side `by`) as `act` says;
  // returns the move it uses. Each of your Pokémon does each once per battle (a Trainer: each once per battle in all); Mega Evolution and Gigantamax
  // don't mix (except Experimentchu).
  function gimmicks(by, f, act, move) {
    // (each side once per battle — except your team: every one of your Pokémon can Mega Evolve,
    // Gigantamax, use a Z-Move and Terastallize once each)
    // (a live battle: each player Mega Evolves, Gigantamaxes, uses a Z-Move and Terastallizes once in all)
    const used = by === 'partner' && !battle.pvp ? {} : battle.used[by]
    const keyStone =
      by === 'partner' ? (battle.pvp ? `${battle.pvp.host}’s Key Stone` : 'your Key Stone') : `${battle.trainer?.name ?? 'its Trainer'}’s Key Stone`
    // Mega Evolution (before it moves): new types and stats (HP stays). With two Mega Stones (X and Y)
    // you pick which.
    const megaPick = f.megas[typeof act.mega === 'number' ? act.mega : 0]
    if (act.mega !== undefined && act.mega !== false && act.mega !== null && megaPick && !f.megaUsed && !used.mega && (f.stackAll || !f.gmaxUsed)) {
      f.megaUsed = true
      used.mega = true
      f.mega = megaPick
      const stats = f.mega.stats
      f.types = f.terastal && f.terastal !== 'stellar' ? f.types : f.mega.types
      if (f.terastal) f.origTypes = f.mega.types
      // its Mega form's ability (Mega Lucario: Adaptability, Mega Mawile: Huge Power…)
      if (f.mega.ability) f.ability = f.mega.ability
      f.stats = statLine(stats, f)
      push({
        by,
        kind: 'mega',
        megaId: f.mega.id,
        stone: f.mega.stone ?? null,
        // (a legendary's own trial — Zygarde — has no Trainer: its stone reacts to its own power)
        text:
          battle.trainer?.trial || battle.trainer?.origin
            ? `${f.species}’s ${f.mega.stoneName ?? 'Mega Stone'} blazes with its own power! ${f.species} has Mega Evolved into ${f.mega.name}!`
            : `${f.name}’s ${f.mega.stoneName ?? 'Mega Stone'} is reacting to ${keyStone}! ${f.name} has Mega Evolved into ${f.mega.name}!`,
      })
    }
    // Gigantamax (holding Max Soup): HP doubles and its moves become Max Moves for GMAX_TURNS of its
    // moves, this one included (Experimentchu Dynamaxes — grows huge as it is — even as a Mega)
    if (act.gmax && f.gmax && !f.gmaxUsed && !f.dynamax && !used.gmax && (f.stackAll || !f.megaUsed)) {
      f.gmaxUsed = true
      used.gmax = true
      f.dynamax = { turns: GMAX_TURNS }
      f.hp *= 2
      f.maxHp *= 2
      push({ by, kind: 'gmax', formId: f.gmax.id ?? (f.megaUsed ? f.mega.id : null), text: `${f.name} ${f.gmax.id ? 'Gigantamaxed' : 'Dynamaxed'}!` })
    }
    // Terastallize (holding a Tera Shard): its type becomes its Tera Type (Stellar keeps its
    // types); Terapagos becomes its Stellar Form
    if (act.tera && f.tera && !f.teraUsed && !used.tera) {
      f.teraUsed = true
      used.tera = true
      f.terastal = f.tera.type
      f.origTypes = f.types
      if (f.tera.type !== 'stellar') f.types = [f.tera.type]
      if (f.tera.stats) {
        const stats = f.tera.stats
        f.stats = statLine(stats, f)
      }
      push({ by, kind: 'tera', teraType: f.tera.type, formId: f.tera.formId ?? null, text: `${f.name} Terastallized into the ${teraName(f.tera.type)} type!` })
    }
    // Gigantamaxed: the move becomes its Max Move (its PP goes down as usual) — unless it uses its
    // Z-Move this turn
    const zNow = act.z && !f.zUsed && !used.z && zMatches(zCrystalOf(f), move)
    if (f.dynamax && move.id !== 'struggle' && !zNow) {
      if (move.ppLeft > 0) move.ppLeft -= 1
      move = { ...maxMoveOf(move, f.gmax), ppLeft: 1 }
    }
    // a Z-Move: the move's Z version, with its Z-Crystal's type (or an exclusive crystal's
    // signature Z-Move, like Pikashunium Z's 10,000,000 Volt Thunderbolt)
    if (zNow) {
      f.zUsed = true
      used.z = true
      if (move.ppLeft > 0) move.ppLeft -= 1
      // …and its Z-Power stays: all its stats up for the rest of the battle, an aura in its crystal's color
      f.zBoost = zCrystalOf(f).zType
      move = { ...zMoveFor(zCrystalOf(f), move), ppLeft: 1 }
      // Experimentchu, Dynamaxed: its Z-Move becomes a Max Z-Move of its own
      if (f.stackAll && f.dynamax) move = maxZMove(move)
    }
    return move
  }

  // Send in party member `index` on side `by` (the one leaving loses its stat changes and
  // Dynamax, but keeps its HP and status)
  function switchIn(by, index) {
    const party = by === 'partner' ? battle.myParty : battle.foeParty
    const leaving = by === 'partner' ? me : foe
    // (Dynamax ends when it leaves — its Dynamax HP stays till the end of the battle)
    if (leaving.dynamax) leaving.dynamax = null
    for (const stat of Object.keys(leaving.stages)) leaving.stages[stat] = 0
    leaving.confused = 0
    leaving.flinch = false
    leaving.style = null
    leaving.agileBonus = false
    const next = party[index]
    if (by === 'partner') {
      battle.myIndex = index
      me = battle.me = next
      push({ by, kind: 'switch', sendOut: 'partner', info: switchInfo(next), text: battle.pvp ? `${battle.pvp.host} sent out ${next.species}!` : `Go, ${next.name}!` })
    } else {
      battle.foeIndex = index
      foe = battle.foe = next
      push({ by, kind: 'switch', sendOut: 'wild', info: switchInfo(next), text: sendText(next) })
    }
    // Terapagos's Tera Shift, then abilities that work as it comes in (Intimidate, Pressure…)
    const shifted = shiftIn(next, by, otherOf(next))
    if (shifted) push(shifted)
    if (otherOf(next).hp > 0) entryAbility(next)
    // (Eternatus's trial: as Eternamax comes in, Zacian and Zamazenta strike it — a share of its HP each)
    if (by === 'wild' && battle.trainer.allies && index === battle.foeParty.length - 1)
      for (const ally of battle.trainer.allies) {
        next.hp = Math.max(1, next.hp - Math.round(next.maxHp * ally.share))
        push({ by: 'partner', kind: 'ally', ally, recoilOn: 'wild', text: ally.text })
      }
  }
  // what's said when the Trainer's next Pokémon comes in (Arceus shifting forms, Zygarde gathering Cells…)
  function sendText(next) {
    const own = battle.trainer.shiftTexts?.[battle.foeParty.indexOf(next) - 1] ?? battle.trainer.shiftText
    return own ? own.replace('{name}', next.species) : `${battle.trainer.name} sent out ${next.species}!`
  }

  function switchInfo(f) {
    return { ...f.display, megaId: f.megaUsed ? f.mega.id : f.shifted ? f.shift.id : null, terastal: f.terastal ?? null, types: f.types }
  }

  // After a turn in a Trainer battle: the Trainer sends in its next Pokémon when one fainted;
  // you choose yours (needSwitch)
  function afterTurn() {
    if (!trainerBattle || battle.over) return
    if (foe.hp <= 0) {
      const next = ableIn(battle.foeParty)
      if (next.length) switchIn('wild', next[0])
    }
    if (me.hp <= 0 && ableIn(battle.myParty).length) battle.needSwitch = true
  }

  // Leftovers at the end of the turn
  function endOfTurn() {
    me.flinch = false
    foe.flinch = false
    if (battle.over) return
    // burn and poison hurt at the end of each turn
    for (const [f, by] of [
      [me, 'wild'],
      [foe, 'partner'],
    ]) {
      if (!['brn', 'psn', 'tox'].includes(f.status) || f.hp <= 0 || f.ability === 'magic-guard') continue
      // Poison Heal: poison heals it instead
      if (f.ability === 'poison-heal' && f.status !== 'brn') {
        if (f.hp < f.maxHp) {
          f.hp = Math.min(f.maxHp, f.hp + Math.max(1, Math.floor(f.maxHp / 8)))
          push({ by: sideOf(f), kind: 'heal', text: `${f.name} restored a little HP!`, ...tag(f) })
        }
        continue
      }
      const part = f.status === 'brn' ? 1 / 16 : f.status === 'psn' ? 1 / 8 : Math.min(15, (f.toxicN += 1)) / 16
      f.hp = Math.max(0, f.hp - Math.max(1, Math.floor(f.maxHp * part)))
      push({
        by,
        kind: 'move',
        m: 1,
        recoilOn: f === me ? 'partner' : 'wild',
        statusTick: f.status,
        text: `${f.name} is hurt by its ${f.status === 'brn' ? 'burn' : 'poison'}!`,
      })
      faintCheck(f, f)
      if (battle.over) return
    }
    // a G-Max Move's lingering damage (fire, vines, cannons, rocks, sand, spikes)
    for (const [f, by] of [
      [foe, 'partner'],
      [me, 'wild'],
    ]) {
      if (f.burning > 0 && f.hp > 0 && f.ability !== 'magic-guard') {
        f.burning -= 1
        f.hp = Math.max(0, f.hp - Math.max(1, Math.floor(f.maxHp / 8)))
        push({ by, kind: 'move', m: 1, recoilOn: f === me ? 'partner' : 'wild', text: `${f.name} is hurt by ${f.burnBy}!` })
        faintCheck(f, f)
        if (battle.over) return
      }
    }
    for (const [f, by] of [
      [me, 'partner'],
      [foe, 'wild'],
    ]) {
      if (has(f, 'leftovers') && f.hp > 0 && f.hp < f.maxHp) {
        f.hp = Math.min(f.maxHp, f.hp + Math.max(1, Math.floor(f.maxHp / 16)))
        push({ by, kind: 'heal', text: `${f.name} restored a little HP using its Leftovers!` })
      }
    }
    for (const f of [me, foe]) {
      if (f.hp <= 0) continue
      // Speed Boost: faster every turn
      if (f.ability === 'speed-boost' && f.stages.speed < 6) changeStats(sideOf(f), { statChanges: [{ stat: 'speed', change: 1 }] }, f, '', tag(f))
      // Shed Skin: a 1 in 3 chance to shed a status
      if (f.ability === 'shed-skin' && f.status && random() < 1 / 3) {
        f.status = null
        f.sleepTurns = 0
        push({ by: sideOf(f), kind: 'cure', statusOn: sideOf(f), text: `${f.name} shed its skin and was cured!`, ...tag(f) })
      }
    }
  }

  // An ability that works as the battle starts
  function entryAbility(f) {
    const other = otherOf(f)
    const side = sideOf(f)
    const raise = (stat) => changeStats(side, { statChanges: [{ stat, change: 1 }] }, f, '', tag(f))
    switch (f.ability) {
      case 'intimidate':
        if (INTIMIDATE_PROOF.has(other.ability)) {
          announce(f, `${f.name} tried to intimidate ${other.lower}…`)
          announce(other, `${other.name} isn’t intimidated!`)
        } else if (other.ability === 'guard-dog') {
          announce(f, `${f.name} tried to intimidate ${other.lower}…`)
          changeStats(sideOf(other), { statChanges: [{ stat: 'attack', change: 1 }] }, other, '', tag(other))
        } else {
          changeStats(side, { statChanges: [{ stat: 'attack', change: -1 }] }, other, '', tag(f))
          if (other.ability === 'rattled') changeStats(sideOf(other), { statChanges: [{ stat: 'speed', change: 1 }] }, other, '', tag(other))
        }
        break
      case 'pressure':
        announce(f, `${f.name} is exerting its Pressure!`)
        break
      case 'unnerve':
        announce(f, `${other.name} is too nervous to eat Berries!`)
        break
      case 'mold-breaker':
        announce(f, `${f.name} breaks the mold!`)
        break
      case 'teravolt':
        announce(f, `${f.name} is radiating a bursting aura!`)
        break
      case 'turboblaze':
        announce(f, `${f.name} is radiating a blazing aura!`)
        break
      case 'intrepid-sword':
        raise('attack')
        break
      case 'dauntless-shield':
        raise('defense')
        break
      case 'frisk':
        if (other.items.length) announce(f, `${f.name} frisked ${other.lower} and found its ${other.items.map((i) => i.name).join(', ')}!`)
        break
      default:
    }
  }

  // Each move also carries what its animation needs (`anim`, see lib/moveFx.js), on the event
  // that says it was used — unless it missed, failed or did nothing (Z-Moves have their own).
  function act(by, move) {
    const start = events.length
    const user = by === 'partner' ? me : foe
    doMove(by, move)
    if (move.zMove) return
    const used = events.slice(start).find((e) => e.by === by && e.text?.startsWith(`${user.name} used`))
    if (!used || !['move', 'heal', 'stat-up', 'stat-down', 'status'].includes(used.kind)) return
    used.anim = {
      id: move.id,
      type: teraMove(move, user).type ?? 'normal',
      category: move.category === 'status' || !move.power ? 'status' : move.category,
      self: move.category === 'status' && selfTargeted(move),
      heal: move.healing > 0,
      drain: move.drain > 0,
      maxMove: Boolean(move.maxMove),
      style: by === 'partner' ? user.style : null,
      plus: (by === 'partner' || Boolean(battle.pvp)) && user.megaUsed && move.power > 0 && move.category !== 'status' && (user.stackAll || (!move.zMove && !move.maxMove)),
      gmaxFx: move.gmaxFx ?? null,
      hits: used.hits ?? 1,
    }
  }

  function doMove(by, move) {
    const user = by === 'partner' ? me : foe
    const target = by === 'partner' ? foe : me
    if (by === 'partner' && random() < battle.disobey) {
      const excuses = ['is loafing around', 'won’t obey', 'turned away', 'is ignoring orders', 'pretended not to hear']
      push({ by, kind: 'skip', text: `${me.name} ${excuses[Math.floor(random() * excuses.length)]}!` })
      return
    }
    if (!canMove(by, user, move)) return
    if (move.maxMove) {
      // (its PP already went down)
    } else if (move.zMove)
      push({
        by,
        kind: 'zmove',
        moveType: move.type,
        zEffect: move.zEffect ?? null,
        zAura: user.zBoost ?? move.type,
        text: `${user.name} surrounded itself with its Z-Power! ${user.name} unleashes its full-force Z-Move! Its Z-Power stays — all its stats rose for the rest of the battle!`,
      })
    else if (move.id !== 'struggle') move.ppLeft = Math.max(0, move.ppLeft - 1)
    // Terastallized: Tera Blast (and Terapagos's Tera Starstorm) take its Tera Type
    move = teraMove(move, user)
    // Pixilate, Refrigerate, Aerilate, Galvanize: its Normal moves take another type (and hit harder)
    if (ATE[user.ability] && move.type === 'normal' && move.category !== 'status' && !move.zMove && !move.maxMove)
      move = { ...move, type: ATE[user.ability], ate: true }
    // Mega Evolved: its damaging moves are Plus Moves — extra damage (not Ash-Greninja: Battle
    // Bond isn't Mega Evolution)
    if ((by === 'partner' || battle.pvp) && user.megaUsed && move.power > 0 && move.category !== 'status' && (user.stackAll || (!move.zMove && !move.maxMove)))
      move = { ...move, plus: true }
    const styleName = by === 'partner' && user.style ? (user.style === 'strong' ? ' in Strong Style' : ' in Agile Style') : ''
    const used = `${user.name} used ${move.name}${move.plus ? '+' : ''}${styleName}!`
    const firstTurn = !user.acted
    user.acted = true
    if (FIRST_TURN_ONLY.has(move.id) && !firstTurn) {
      push({ by, kind: 'miss', text: `${used} But it failed!` })
      return
    }
    // Protean / Libero: once a battle, it becomes the type of the move it's about to use
    if ((user.ability === 'protean' || user.ability === 'libero') && !user.proteanUsed && !user.terastal && move.type && move.type !== 'stellar' && !(user.types.length === 1 && user.types[0] === move.type)) {
      user.proteanUsed = true
      user.types = [move.type]
      announce(user, `${user.name}’s type changed to ${teraName(move.type)}!`)
    }
    const aimsAtTarget = move.category !== 'status' || !selfTargeted(move)
    // Max Guard protects it from everything this turn
    if (move.maxGuard) {
      user.protecting = true
      push({ by, kind: 'stat-up', statOn: by, text: `${used} ${user.name} protected itself!` })
      return
    }
    if (aimsAtTarget && target.protecting) {
      push({ by, kind: 'miss', text: `${used} ${target.name} protected itself!` })
      return
    }

    // abilities that soak up a type of move: Levitate, Volt Absorb, Flash Fire, Lightning Rod…
    const absorb = aimsAtTarget && move.type ? ABSORB[defAbility(target, user)] : null
    if (absorb && absorb.type === move.type && (move.category !== 'status' || target.ability !== 'levitate')) {
      const side = sideOf(target)
      if (absorb.heal && target.hp < target.maxHp) {
        target.hp = Math.min(target.maxHp, target.hp + Math.max(1, Math.floor(target.maxHp / 4)))
        push({ by, kind: 'heal', text: `${used} ${target.name} restored HP!`, ...tag(target) })
      } else if (absorb.flash) {
        target.flashFire = true
        push({ by, kind: 'miss', m: 0, text: `${used} The power of ${target.lower}’s Fire-type moves rose!`, ...tag(target) })
      } else if (absorb.stat) {
        push({ by, kind: 'miss', m: 0, text: used })
        changeStats(side, { statChanges: [{ stat: absorb.stat[0], change: absorb.stat[1] }] }, target, '', tag(target))
      } else push({ by, kind: 'miss', m: 0, text: `${used} It doesn’t affect ${target.lower}…`, ...tag(target) })
      return
    }

    // accuracy (moves with no accuracy never miss; nor does anything with No Guard around)
    const noGuard = user.ability === 'no-guard' || target.ability === 'no-guard'
    if (aimsAtTarget && move.accuracy != null && !noGuard) {
      const accAbility = (user.ability === 'compound-eyes' ? 1.3 : 1) * (user.ability === 'hustle' && move.category === 'physical' ? 0.8 : 1)
      const chance = move.accuracy * accAbility * accuracyMult(Math.max(-6, Math.min(6, user.stages.accuracy - target.stages.evasion)))
      if (random() * 100 >= chance) {
        push({ by, kind: 'miss', text: `${used} But it missed!` })
        return
      }
    }

    // status moves: heal, or change stats
    if (move.category === 'status' || !move.power) {
      // Rest: it falls asleep for 2 turns and is fully healed (and cured)
      if (move.id === 'rest') {
        if (user.hp >= user.maxHp || user.status === 'slp' || STATUS_IMMUNE[user.ability]?.includes('slp')) {
          push({ by, kind: 'info', text: `${used} But it failed!` })
          return
        }
        user.hp = user.maxHp
        user.status = 'slp'
        user.sleepTurns = 2
        push({ by, kind: 'status', status: 'slp', statusOn: by, text: `${used} ${user.name} slept and became healthy!` })
        return
      }
      if (move.healing > 0) {
        if (user.hp >= user.maxHp) {
          push({ by, kind: 'info', text: `${used} But it failed! Its HP is already full.` })
          return
        }
        user.hp = Math.min(user.maxHp, user.hp + Math.max(1, Math.floor((user.maxHp * move.healing) / 100)))
        push({ by, kind: 'heal', text: `${used} ${user.name} regained health!` })
      }
      const status = statusOf(move)
      if (status) {
        inflict(by, target, status, used, move)
        if (move.statChanges.length) changeStats(by, move, selfTargeted(move) ? user : target, '')
        return
      }
      if (move.statChanges.length) changeStats(by, move, selfTargeted(move) ? user : target, used)
      else if (!move.healing) push({ by, kind: 'info', text: `${used} But nothing happened!` })
      return
    }

    // attacks
    // (Scrappy: its Normal and Fighting moves hit Ghost types)
    const scrappy = user.ability === 'scrappy' && (move.type === 'normal' || move.type === 'fighting')
    const m = move.type ? effectiveness(chart, move, scrappy ? target.types.filter((t) => t !== 'ghost') : target.types) : 1
    if (m === 0) {
      push({ by, kind: 'miss', m: 0, text: `${used} It doesn’t affect ${target.lower}…` })
      return
    }
    // Wonder Guard: only super-effective moves hurt it
    if (defAbility(target, user) === 'wonder-guard' && m < 2 && move.type) {
      push({ by, kind: 'miss', m: 0, text: `${used} It doesn’t affect ${target.lower}…`, ...tag(target) })
      return
    }
    // Ash-Greninja's Water Shuriken: stronger, and always 3 hits
    const shuriken = user.bonded && move.id === 'water-shuriken'
    const power = shuriken ? 20 : move.power
    // (Skill Link: multi-hit moves always hit the most times)
    const hits = shuriken
      ? 3
      : move.minHits
        ? user.ability === 'skill-link'
          ? (move.maxHits ?? move.minHits)
          : move.minHits + Math.floor(random() * ((move.maxHits ?? move.minHits) - move.minHits + 1))
        : 1
    const physical = move.category === 'physical'
    const attack = user.stats[physical ? 'attack' : 'special-attack'] * zMult(user) * stageMult(user.stages[physical ? 'attack' : 'special-attack'])
    const defense = target.stats[physical ? 'defense' : 'special-defense'] * zMult(target) * stageMult(target.stages[physical ? 'defense' : 'special-defense'])
    // (Adaptability: its same-type bonus is ×2)
    const stab = stabOf(user, move.type) * (user.ability === 'adaptability' && stabOf(user, move.type) === 1.5 ? 4 / 3 : 1)
    // (Super Luck: crits more; Battle Armor / Shell Armor: never takes one; Sniper: they hit harder)
    const noCrit = ['battle-armor', 'shell-armor'].includes(defAbility(target, user))
    const critChance = noCrit
      ? 0
      : Math.min(0.5, user.crit * user.critBoost * (move.critRate >= 2 ? 6 : move.critRate ? 3 : 1) * (has(user, 'scope-lens') ? 2 : 1) * (user.ability === 'super-luck' ? 2 : 1))
    const critMult = user.ability === 'sniper' ? 2.25 : 1.5
    // held items that power up moves
    const itemBoost =
      (user.items.some((i) => i.boost && i.boost === move.type) ? 1.2 : 1) *
      (has(user, 'muscle-band') && physical ? 1.1 : 1) *
      (has(user, 'wise-glasses') && !physical ? 1.1 : 1) *
      (has(user, 'expert-belt') && m >= 2 ? 1.2 : 1) *
      (has(user, 'life-orb') ? 1.3 : 1) *
      // Ogerpon's masks
      (has(user, 'mask') ? 1.2 : 1) *
      // a Mega Evolved Pokémon's Plus Moves
      (move.plus ? PLUS_BOOST : 1) *
      // burned: its physical moves do half damage (not with Guts)
      (physical && user.status === 'brn' && user.ability !== 'guts' ? 0.5 : 1) *
      // abilities: Blaze, Technician, Huge Power, Thick Fat, Multiscale, Tinted Lens…
      attackBoost(user, move, physical) *
      (defAbility(target, user) ? defenseBoost(target, move, physical, m) : 1) *
      (user.ability === 'tinted-lens' && m < 1 ? 2 : 1) *
      // Strong Style ×1.5, Agile Style ×0.75
      (user.style === 'strong' ? STRONG_STYLE : user.style === 'agile' ? AGILE_STYLE : 1)
    let dealt = 0
    let sash = false
    let sturdy = false
    let crits = 0
    let landed = 0
    for (let i = 0; i < hits && target.hp > 0; i++) {
      const crit = random() < critChance
      const base = Math.floor(Math.floor((Math.floor((2 * user.level) / 5 + 2) * power * attack) / defense) / 50) + 2
      const spread = 0.85 + random() * 0.15
      let damage = Math.max(1, Math.floor(base * stab * m * spread * (crit ? critMult : 1) * itemBoost * (by === 'partner' && !battle.pvp ? 1.1 : 1)))
      // Sturdy: at full HP, it can't be knocked out in one hit
      if (defAbility(target, user) === 'sturdy' && target.hp === target.maxHp && damage >= target.hp && target.hp > 1) {
        damage = target.hp - 1
        sturdy = true
      }
      // Focus Sash: at full HP, it hangs on with 1 HP (used up)
      if (has(target, 'focus-sash') && target.hp === target.maxHp && damage >= target.hp) {
        damage = target.hp - 1
        target.used.push(itemWith(target, 'focus-sash').id)
        sash = true
      }
      target.hp = Math.max(0, target.hp - damage)
      dealt += damage
      if (crit) crits += 1
      landed += 1
    }
    const notes = [
      crits ? (landed > 1 && crits > 1 ? `${crits} critical hits!` : 'A critical hit!') : '',
      m >= 2 ? 'It’s super effective!' : m < 1 ? 'It’s not very effective…' : '',
      landed > 1 ? `It hit ${landed} times!` : '',
    ].filter(Boolean)
    push({ by, kind: 'move', m, crit: crits > 0, hits: landed, moveType: move.type, zMove: Boolean(move.zMove), zEffect: move.zEffect ?? null, text: `${used} ${notes.join(' ')}`.trim() })
    if (sash) push({ by, kind: 'info', text: `${target.name} hung on using its Focus Sash!` })
    if (sturdy) announce(target, `${target.name} endured the hit!`)
    // Battle Bond: the first time it takes damage (and stays standing), its bond with you peaks
    // and it changes form until the battle ends
    if (target.bond && !target.bonded && dealt > 0 && target.hp > 0) {
      target.bonded = true
      const stats = target.bond.stats
      target.stats = statLine(stats, target)
      push({
        by: by === 'partner' ? 'wild' : 'partner',
        kind: 'bond',
        formId: target.bond.id,
        ...tag(target),
        text: `${target.name} became fully charged due to its bond with its Trainer! ${target.name} became ${target.bond.name}!`,
      })
    }
    // a berry when HP falls to half (used up)
    const berry = itemWith(target, 'berry')
    if (berry && target.hp > 0 && target.hp <= target.maxHp / 2 && user.ability !== 'unnerve') {
      target.used.push(berry.id)
      const heal = berry.heal ?? Math.floor((target.maxHp * (berry.healPct ?? 25)) / 100)
      target.hp = Math.min(target.maxHp, target.hp + heal)
      push({ by: by === 'partner' ? 'wild' : 'partner', kind: 'heal', text: `${target.name} restored its health using its ${berry.name}!` })
    }
    // Shell Bell heals a little; Life Orb costs a little HP
    if (has(user, 'shell-bell') && dealt > 0 && user.hp > 0 && user.hp < user.maxHp) {
      user.hp = Math.min(user.maxHp, user.hp + Math.max(1, Math.floor(dealt / 8)))
      push({ by, kind: 'heal', text: `${user.name} restored a little HP using its Shell Bell!` })
    }
    if (has(user, 'life-orb') && dealt > 0 && user.hp > 0 && user.ability !== 'magic-guard' && !sheerForce(user.ability, move)) {
      user.hp = Math.max(0, user.hp - Math.max(1, Math.floor(user.maxHp / 10)))
      push({ by, kind: 'move', m: 1, text: `${user.name} lost some of its HP!`, recoilOn: by })
    }

    // drain heals the user; recoil hurts it (Struggle: a quarter of its max HP)
    if (move.drain > 0 && user.hp < user.maxHp) {
      user.hp = Math.min(user.maxHp, user.hp + Math.max(1, Math.floor((dealt * move.drain) / 100)))
      push({ by, kind: 'heal', text: `${target.name} had its energy drained!` })
    } else if (move.drain < 0 && (move.id === 'struggle' || (user.ability !== 'rock-head' && user.ability !== 'magic-guard'))) {
      const recoil = move.id === 'struggle' ? Math.floor(user.maxHp / 4) : Math.floor((dealt * -move.drain) / 100)
      user.hp = Math.max(0, user.hp - Math.max(1, recoil))
      push({ by, kind: 'move', m: 1, text: `${user.name} is damaged by recoil!`, recoilOn: by })
    }

    // what a Max Move / G-Max Move also does
    const extra = move.maxEffect
    if (extra && dealt > 0) {
      if (extra.user.length && user.hp > 0) changeStats(by, { statChanges: extra.user }, user, '')
      if (extra.target.length && target.hp > 0) changeStats(by, { statChanges: extra.target }, target, '')
      if (extra.burn && target.hp > 0) {
        target.burning = 4
        target.burnBy = move.name
        push({ by, kind: 'info', text: `${target.name} is caught in ${move.name}!` })
      }
      if (extra.heal && user.hp > 0 && user.hp < user.maxHp) {
        user.hp = Math.min(user.maxHp, user.hp + Math.floor(user.maxHp / extra.heal))
        push({ by, kind: 'heal', text: `${user.name} regained health from ${move.name}!` })
      }
      if (extra.money) {
        battle.goldRush = (battle.goldRush ?? 0) + 1
        push({ by, kind: 'info', text: 'Coins scattered everywhere!' })
      }
      if (extra.crit && user.critBoost < 4) {
        user.critBoost *= 2
        push({ by, kind: 'stat-up', statOn: by, text: `${user.name} is getting pumped!` })
      }
    }

    // (Sheer Force: no added effects; Serene Grace: they happen twice as often)
    const sheer = sheerForce(user.ability, move)
    const grace = user.ability === 'serene-grace' ? 2 : 1
    if (move.statChanges.length && !(sheer && move.statChance < 100) && random() * 100 < (move.statChance || 100) * grace) {
      const who = changesUser(move) ? user : target
      if (who.hp > 0) changeStats(by, move, who, '')
    }
    // a chance to burn, poison, paralyze, freeze, put to sleep or confuse; to make it flinch
    if (dealt > 0 && target.hp > 0) {
      const status = statusOf(move)
      if (status && !sheer && random() * 100 < (move.ailmentChance || 100) * grace) inflict(by, target, status, '', move, true)
      // (Stench: a 1 in 10 chance to flinch; Inner Focus: never flinches)
      const flinch = sheer ? 0 : (move.flinchChance || (user.ability === 'stench' ? 10 : 0)) * grace
      if (flinch && random() * 100 < flinch && defAbility(target, user) !== 'inner-focus') target.flinch = true
      // a Fire move thaws a frozen Pokémon
      if (target.status === 'frz' && move.type === 'fire') {
        target.status = null
        push({ by, kind: 'cure', statusOn: by === 'partner' ? 'wild' : 'partner', text: `${target.name} thawed out!` })
      }
    }
    // touching it: Static, Flame Body, Poison Point, Effect Spore (3 in 10); Rough Skin, Iron Barbs
    if (dealt > 0 && contact(move) && user.hp > 0) {
      const side = sideOf(target)
      const given = CONTACT_STATUS[target.ability]
      if (given && random() < 0.3) {
        const status = given === 'spore' ? ['psn', 'par', 'slp'][Math.floor(random() * 3)] : given
        if (!(given === 'spore' && user.types.includes('grass'))) inflict(side, user, status, '', null, true, tag(target))
      }
      if ((target.ability === 'rough-skin' || target.ability === 'iron-barbs') && user.ability !== 'magic-guard') {
        user.hp = Math.max(0, user.hp - Math.max(1, Math.floor(user.maxHp / 8)))
        push({ by: side, kind: 'move', m: 1, recoilOn: by, text: `${user.name} was hurt!`, ...tag(target) })
      }
      // Poison Touch: its own touch may poison
      if (user.ability === 'poison-touch' && target.hp > 0 && random() < 0.3) inflict(by, target, 'psn', '', null, true, tag(user))
    }
    faintCheck(target, user)
  }

  // Give `target` a status (`quiet`: a move's side effect — no message when it can't)
  // (`extra`: the ability pop-up when an ability gave it — Static, Flame Body…)
  function inflict(by, target, status, used, move, quiet = false, extra = {}) {
    const on = target === me ? 'partner' : 'wild'
    const fail = (text, more = {}) => !quiet && push({ by, kind: 'info', text: `${used} ${text}`.trim(), ...more })
    if (target.hp <= 0) return false
    // abilities that keep a status away (Insomnia, Limber, Own Tempo…), unless it's a Mold Breaker's move
    const inflicter = by === 'partner' ? me : foe
    if (STATUS_IMMUNE[target.ability]?.includes(status) && (inflicter === target || !MOLD_BREAKER.has(inflicter.ability)))
      return fail(`It doesn’t affect ${target.lower}…`, tag(target))
    if (status === 'confusion') {
      if (target.confused > 0) return fail(`${target.name} ${ALREADY.confusion}`)
      target.confused = 2 + Math.floor(random() * 4)
      push({ by, kind: 'status', status: 'confusion', statusOn: on, text: `${used} ${target.name} ${INFLICTED.confusion}`.trim(), ...extra })
      lumCheck(target)
      return true
    }
    if (target.status) return fail(target.status === status || (status === 'tox' && target.status === 'psn') ? `${target.name} ${ALREADY[target.status]}` : 'But it failed!')
    // (Thunder Wave doesn't affect Ground types; Electric types can't be paralyzed…)
    const types = target.types
    if (typeImmune(status, types) || (move?.id === 'thunder-wave' && types.includes('ground')))
      return fail(`It doesn’t affect ${target.lower}…`)
    target.status = status
    // (Early Bird: it wakes up twice as fast)
    if (status === 'slp') target.sleepTurns = Math.floor((1 + Math.floor(random() * 3)) / (target.ability === 'early-bird' ? 2 : 1))
    if (status === 'tox') target.toxicN = 0
    push({ by, kind: 'status', status, statusOn: on, text: `${used} ${target.name} ${INFLICTED[status]}`.trim(), ...extra })
    // Synchronize: a burn, poison or paralysis from the other Pokémon is passed back to it
    if (target.ability === 'synchronize' && inflicter !== target && ['brn', 'psn', 'tox', 'par'].includes(status))
      inflict(on, inflicter, status, '', null, true, tag(target))
    lumCheck(target)
    return true
  }

  // A held Lum Berry cures a status (or confusion) right away (used up)
  function lumCheck(f) {
    const lum = itemWith(f, 'lum')
    if (!lum || (!f.status && !f.confused) || otherOf(f).ability === 'unnerve') return
    f.used.push(lum.id)
    f.status = null
    f.confused = 0
    f.sleepTurns = 0
    push({ by: f === me ? 'partner' : 'wild', kind: 'cure', statusOn: f === me ? 'partner' : 'wild', text: `${f.name}’s Lum Berry cured it!` })
  }

  // Before a Pokémon moves: is it asleep, frozen, paralyzed, flinching or confused?
  function canMove(by, user, move) {
    const on = by
    // Truant: it loafs around every other turn
    if (user.ability === 'truant') {
      user.truant = !user.truant
      if (!user.truant) {
        push({ by, kind: 'skip', text: `${user.name} is loafing around!`, ...tag(user) })
        return false
      }
    }
    if (user.flinch) {
      user.flinch = false
      push({ by, kind: 'skip', statusFx: 'flinch', statusOn: on, text: `${user.name} flinched and couldn’t move!` })
      // Steadfast: flinching makes it faster
      if (user.ability === 'steadfast') changeStats(by, { statChanges: [{ stat: 'speed', change: 1 }] }, user, '', tag(user))
      return false
    }
    if (user.status === 'slp') {
      if (user.sleepTurns > 0) {
        user.sleepTurns -= 1
        push({ by, kind: 'skip', statusFx: 'slp', statusOn: on, text: `${user.name} is fast asleep.` })
        return false
      }
      user.status = null
      push({ by, kind: 'cure', statusOn: on, text: `${user.name} woke up!` })
    }
    if (user.status === 'frz') {
      if (move.type === 'fire' || random() < 0.2) {
        user.status = null
        push({ by, kind: 'cure', statusOn: on, text: `${user.name} thawed out!` })
      } else {
        push({ by, kind: 'skip', statusFx: 'frz', statusOn: on, text: `${user.name} is frozen solid!` })
        return false
      }
    }
    if (user.status === 'par' && random() < 0.25) {
      push({ by, kind: 'skip', statusFx: 'par', statusOn: on, text: `${user.name} is paralyzed! It can’t move!` })
      return false
    }
    if (user.confused > 0) {
      user.confused -= 1
      if (user.confused === 0) {
        push({ by, kind: 'cure', statusOn: on, text: `${user.name} snapped out of its confusion!` })
        return true
      }
      push({ by, kind: 'skip', statusFx: 'confusion', statusOn: on, text: `${user.name} is confused!` })
      if (random() < 1 / 3) {
        // it hits itself: a 40-power typeless physical hit
        const attack = user.stats.attack * zMult(user) * stageMult(user.stages.attack)
        const defense = user.stats.defense * zMult(user) * stageMult(user.stages.defense)
        const damage = Math.max(1, Math.floor(Math.floor((Math.floor((2 * user.level) / 5 + 2) * 40 * attack) / defense) / 50) + 2)
        user.hp = Math.max(0, user.hp - damage)
        push({ by, kind: 'move', m: 1, recoilOn: by, text: 'It hurt itself in its confusion!' })
        faintCheck(user, user)
        return false
      }
    }
    return true
  }

  // (`extra`: the ability pop-up when an ability did it — Intimidate, Speed Boost…)
  function changeStats(by, move, who, prefix, extra = {}) {
    const side = sideOf(who)
    const byFoe = by !== side
    // Contrary turns changes around; Simple doubles them
    const flip = who.ability === 'contrary' ? -1 : 1
    const times = who.ability === 'simple' ? 2 : 1
    const changes = move.statChanges.map(({ stat, change }) => ({ stat, change: change * flip * times }))
    // Clear Body, Hyper Cutter, Keen Eye…: the other Pokémon can't lower these stats
    const guard = STAT_GUARD[who.ability]
    const blocked = (c) => byFoe && c.change < 0 && guard && (guard === 'all' || guard === c.stat)
    const kept = changes.filter((c) => !blocked(c))
    if (kept.length < changes.length) {
      const what = guard === 'all' ? 'stats' : STAT_NAMES[guard]
      if (!kept.length) push({ by: side, kind: 'ability', text: [prefix, `${who.name}’s ${what} ${guard === 'all' ? 'were' : 'was'} not lowered!`].filter(Boolean).join(' '), ...tag(who) })
      else announce(who, `${who.name}’s ${what} ${guard === 'all' ? 'were' : 'was'} not lowered!`)
    }
    if (!kept.length) return
    let lowered = false
    const lines = kept.map(({ stat, change }) => {
      const before = who.stages[stat] ?? 0
      const after = Math.max(-6, Math.min(6, before + change))
      who.stages[stat] = after
      if (after < before) lowered = true
      return stageText(who, stat, change, after - before)
    })
    const up = kept.every((c) => c.change > 0)
    push({ by, kind: up ? 'stat-up' : 'stat-down', text: [prefix, ...lines].filter(Boolean).join(' '), statOn: side, ...extra })
    // Defiant / Competitive: having a stat lowered by the other Pokémon sharply raises Attack / Sp. Atk
    if (byFoe && lowered && (who.ability === 'defiant' || who.ability === 'competitive') && who.hp > 0)
      changeStats(side, { statChanges: [{ stat: who.ability === 'defiant' ? 'attack' : 'special-attack', change: 2 }] }, who, '', tag(who))
  }

  function faintCheck(target, user) {
    for (const f of [target, user]) {
      if (f.hp > 0 || battle.over) continue
      const isMe = f === me
      // (a Trainer battle goes on while either side has Pokémon left)
      const othersLeft = ableIn(isMe ? battle.myParty : battle.foeParty).length > 0
      if (!othersLeft) battle.over = isMe ? 'lost' : 'won'
      push({ by: isMe ? 'wild' : 'partner', kind: 'faint', faint: isMe ? 'partner' : 'wild', text: `${f.name} fainted!` })
      // Moxie, Beast Boost, Chilling / Grim Neigh, Soul-Heart: knocking it out raises a stat —
      // kept for the next battle while the DexNav chain lasts
      // (a live battle: either side's)
      const ko = isMe ? foe : me
      if ((battle.pvp || !isMe) && user === ko && ko.hp > 0 && KO_BOOST[ko.ability]) {
        const stat =
          KO_BOOST[ko.ability] === 'best'
            ? ['attack', 'defense', 'special-attack', 'special-defense', 'speed'].reduce((a, b) => (ko.stats[b] > ko.stats[a] ? b : a))
            : KO_BOOST[ko.ability]
        if (ko.stages[stat] < 6) {
          ko.stages[stat] += 1
          if (!battle.pvp) ko.chainBoost[stat] = Math.min(6, (ko.chainBoost[stat] ?? 0) + 1)
          push({ by: sideOf(ko), kind: 'stat-up', statOn: sideOf(ko), text: `${ko.name}’s ${STAT_NAMES[stat]} rose!`, ...tag(ko) })
        }
      }
    }
  }
}

/** EXP for a battle (a quarter if your partner lost; none for running away). */
export function battleExp(wild, won) {
  const bonus = wild.rarity === 'legendary' ? 3 : wild.rarity === 'pseudo' ? 2 : 1
  return Math.max(1, Math.round(wild.level * 6 * (wild.total / 400) * bonus * (won ? 1 : 0.25)))
}
