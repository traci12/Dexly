import { readPref, writePref } from './prefs.js'
import { BEST_FRIEND, HYPER_RIBBON, MARKS, TRAINING_RIBBON } from './ribbons.js'

// Your partner Pokémon, kept in the PC (saved on the device).
//
// Affection 0–100 (shown as 0–5 hearts). Tapping your partner raises it once per day (+10, +5
// more on a 3-day streak). Missing 3 days in a row lowers it (−15), and again for every further
// 3 days missed. Every tap changes its emotion (likelier to be a happy one the closer you are);
// tapping too much annoys it (−1 affection each time, up to −5 a day). Emotions and affection
// matter in battle (see battleMods), and a partner that loses a battle rests with Chansey.

export const STARTERS = [
  {
    id: 1,
    name: 'Bulbasaur',
    types: ['grass', 'poison'],
    about: 'Grass and Poison type. It carries a seed on its back that grows along with it.',
  },
  {
    id: 4,
    name: 'Charmander',
    types: ['fire'],
    about: 'Fire type. The flame on its tail shows how it feels, so keep it burning bright!',
  },
  {
    id: 7,
    name: 'Squirtle',
    types: ['water'],
    about: 'Water type. It ducks into its shell when surprised, then sprays water back!',
  },
]

// Levels: every partner starts at Lv. 3. EXP needed for the next level = 10 × current level.
export const START_LEVEL = 3
export const MAX_LEVEL = 100
export const expToNext = (level) => 10 * level

// When each starter evolves (as in the games) and into what.
export const EVOLUTIONS = {
  1: { at: 16, to: 2, name: 'Ivysaur' },
  2: { at: 32, to: 3, name: 'Venusaur' },
  4: { at: 16, to: 5, name: 'Charmeleon' },
  5: { at: 36, to: 6, name: 'Charizard' },
  7: { at: 16, to: 8, name: 'Wartortle' },
  8: { at: 36, to: 9, name: 'Blastoise' },
}
const STAGES = { 1: 1, 2: 2, 3: 3, 4: 1, 5: 2, 6: 3, 7: 1, 8: 2, 9: 3 }
export const partnerStage = (p) => STAGES[p?.id] ?? 1

export const PET_GAIN = 10
export const STREAK_BONUS = 5
export const MISS_PENALTY = 15
const START_AFFECTION = 10

export const LEVELS = ['Shy', 'Getting used to you', 'Friendly', 'Close', 'Very close', 'Best friends']

// Local calendar day on the device, e.g. "2026-11-30".
export const dayOf = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export function daysBetween(from, to) {
  const [a, b] = [from, to].map((d) => {
    const [y, m, day] = d.split('-').map(Number)
    return Date.UTC(y, m - 1, day)
  })
  return Math.round((b - a) / 86_400_000)
}

export const hearts = (affection) => Math.min(5, Math.floor(affection / 20))

const clamp = (n) => Math.max(0, Math.min(100, n))

// Ribbons a Pokémon earns by itself (lib/ribbons.js), kept for good: max affection (5 hearts) —
// the Best Friend Ribbon; all 510 EVs trained — the Training Ribbon; every IV 31 (Hyper Trained) —
// the Hyper Trained Ribbon
const earned = (p) => [
  (p.affection ?? 0) >= 100 && BEST_FRIEND,
  (p.evs ?? []).reduce((a, b) => a + (Number(b) || 0), 0) >= 510 && TRAINING_RIBBON,
  p.ivs?.length === 6 && p.ivs.every((v) => v >= 31) && HYPER_RIBBON,
]
const withBestFriend = (p) => {
  if (!p) return p
  const missing = earned(p).filter((id) => id && !p.ribbons?.includes(id))
  return missing.length ? { ...p, ribbons: [...(p.ribbons ?? []), ...missing] } : p
}
const EXPERIMENTCHU_MARKS = MARKS.filter((m) => m.for.startsWith('experimentchu-')).map((m) => m.id)

// Partners chosen before levels existed start at Lv. 3 too.
const withLevel = (p) => (p ? { level: START_LEVEL, exp: 0, ...p } : p)

// Abilities: each Pokémon keeps an ability slot (1 or 2: its regular abilities, 3: its hidden
// ability — see lib/abilities.js), which stays the same when it evolves, like in the games.
// Pokémon from before abilities get one now: a regular one at random (the Mystery Gift Mewtwo
// its hidden ability, Unnerve).
export const randomAbilitySlot = (random = Math.random) => (random() < 0.5 ? 1 : 2)
// (The first Battle Bond Greninja gifts were its Battle Bond form: now a regular Greninja with Battle Bond.)
// Each Pokémon you own has its own id (`uid`), so My Team can point at it.
const newUid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
// (Experimentchu is shiny — ones received before it was are now too; so is the Mystery Gift Mewtwo.)
const withAbility = (p) => {
  if (p && !p.uid) p = { ...p, uid: newUid() }
  if (p?.form === 10116) p = { ...p, form: null, ability: 'battle-bond' }
  if (p?.special === 'experimentchu' && !p.shiny) p = { ...p, shiny: true }
  // (Experimentchu: Lv. 100 and max affection, with its marks — one for every region)
  if (p?.special === 'experimentchu' && (p.level < MAX_LEVEL || (p.affection ?? 0) < 100 || EXPERIMENTCHU_MARKS.some((id) => !p.ribbons?.includes(id))))
    p = { ...p, level: MAX_LEVEL, exp: 0, affection: 100, ribbons: [...new Set([...(p.ribbons ?? []), ...EXPERIMENTCHU_MARKS])] }
  p = withBestFriend(p)
  if (p?.id === 150 && /Mewtwo with Mewtwonite/.test(p.gift ?? '') && !p.shiny) p = { ...p, shiny: true }
  return p && !p.abilitySlot ? { ...p, abilitySlot: p.gift && p.id === 150 ? 3 : randomAbilitySlot() } : p
}

const savedPartner = readPref('partner', null)
let state = withAbility(withLevel(savedPartner))
// (keep the ids given to Pokémon from before they had one)
// (and anything the migrations changed: Experimentchu's level and marks, a Best Friend Ribbon…)
if (state && JSON.stringify(state) !== JSON.stringify(savedPartner)) writePref('partner', state)
const listeners = new Set()

function save(next) {
  next = withBestFriend(next)
  state = next
  writePref('partner', next)
  listeners.forEach((listener) => listener(next))
}

export const getPartner = () => state

export function subscribePartner(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Choose a starter. */
export function choosePartner(starter, nickname, now = new Date()) {
  const today = dayOf(now)
  save({
    uid: newUid(),
    id: starter.id,
    species: starter.name,
    nickname: nickname?.trim() || null,
    abilitySlot: randomAbilitySlot(),
    chosenOn: today,
    level: START_LEVEL,
    exp: 0,
    affection: START_AFFECTION,
    lastPet: null,
    streak: 0,
    penalties: 0, // 3-day misses already counted since the last pet
    upsetOn: null, // day affection last dropped (it's angry that day)
    lastChange: null, // { kind: 'drop', amount, missed } to tell you about on your visit
  })
}

export const partnerName = (p) => p?.nickname || p?.species || ''

/** The Poké Ball a Pokémon you own was caught in (a starter: a Poké Ball; a gift: a Cherish Ball). */
export const ballOf = (p) => p?.ball ?? (p?.gift ? 'cherish-ball' : 'poke-ball')

/**
 * Apply missed-day penalties (call when the PC opens). Returns the updated partner and how
 * much affection was lost now (0 if none).
 */
export function checkMissedDays(now = new Date()) {
  if (!state) return { partner: null, lost: 0 }
  const today = dayOf(now)
  const since = state.lastPet ?? state.chosenOn
  const missed = Math.max(0, daysBetween(since, today) - 1) // whole days with no visit
  const blocks = Math.floor(missed / 3)
  if (blocks <= state.penalties) return { partner: state, lost: 0 }
  const lost = Math.min(state.affection, (blocks - state.penalties) * MISS_PENALTY)
  save({
    ...state,
    affection: clamp(state.affection - lost),
    penalties: blocks,
    streak: 0,
    upsetOn: today,
    lastChange: { kind: 'drop', amount: lost, missed },
  })
  return { partner: state, lost }
}

export const canPetToday = (p = state, now = new Date()) => Boolean(p) && p.lastPet !== dayOf(now)

/** Tap your partner. Returns the affection gained (0 if already done today). */
export function petPartner(now = new Date()) {
  if (!state || !canPetToday(state, now)) return 0
  const today = dayOf(now)
  const streak = state.lastPet && daysBetween(state.lastPet, today) === 1 ? state.streak + 1 : 1
  const gain = PET_GAIN + (streak >= 3 ? STREAK_BONUS : 0)
  const before = state.affection
  save({ ...state, affection: clamp(before + gain), lastPet: today, streak, penalties: 0, upsetOn: null, lastChange: null })
  return state.affection - before
}

/**
 * Add EXP from an adventure. Returns { levelsGained, level, evolved: { from, to } | null }.
 * Evolves (keeping the nickname) when it reaches its evolution level.
 */
/**
 * Gain EXP; levels up and evolves. `evolve(id, level, affection)` → { to, name } | null says
 * when a species evolves (lib/evolution.js); without it, the starters' evolutions above.
 */
export function gainExp(amount, { evolve } = {}) {
  if (!state || amount <= 0) return { levelsGained: 0, level: state?.level ?? START_LEVEL, evolved: null }
  let { level, exp, id, species } = state
  let form = state.form ?? null
  const startLevel = level
  exp += Math.round(amount)
  while (level < MAX_LEVEL && exp >= expToNext(level)) {
    exp -= expToNext(level)
    level += 1
  }
  if (level >= MAX_LEVEL) exp = 0
  let evolved = null
  const evolutionOf = (speciesId) =>
    evolve
      ? evolve(speciesId, level, state.affection ?? 0, form)
      : EVOLUTIONS[speciesId] && level >= EVOLUTIONS[speciesId].at
        ? { to: EVOLUTIONS[speciesId].to, name: EVOLUTIONS[speciesId].name }
        : null
  // only on a level-up; several levels at once could pass two evolutions
  for (let step = 0; level > startLevel && step < 2; step++) {
    const next = evolutionOf(id)
    if (!next) break
    evolved = { from: evolved?.from ?? species, fromId: evolved?.fromId ?? id, to: next.name, toId: next.to }
    // a nickname stays; the species name changes
    species = next.name
    id = next.to
    form = next.form ?? null
  }
  save({ ...state, level, exp, id, species, form })
  return { levelsGained: level - startLevel, level, evolved }
}

/**
 * EXP for one of your Box Pokémon (by `uid`) — a League win shares EXP with the whole team. It
 * levels up; an evolution it's ready for happens when you next open the PC (BoxEvolutions).
 * Returns { levelsGained, level }.
 */
export function gainExpOwned(uid, amount) {
  const p = box.find((b) => b.uid === uid)
  if (!p || amount <= 0) return { levelsGained: 0, level: p?.level ?? START_LEVEL }
  let { level, exp = 0 } = p
  const startLevel = level
  exp += Math.round(amount)
  while (level < MAX_LEVEL && exp >= expToNext(level)) {
    exp -= expToNext(level)
    level += 1
  }
  if (level >= MAX_LEVEL) exp = 0
  saveBox(box.map((b) => (b.uid === uid ? { ...b, level, exp } : b)))
  return { levelsGained: level - startLevel, level }
}

/** Save the moves your partner knows (move ids, up to 4; see lib/moves.js). */
export function setPartnerMoves(moves) {
  if (state) save({ ...state, moves: moves.slice(0, 4) })
}

export function renamePartner(nickname) {
  // (a special Pokémon's name is fixed)
  if (state && !state.special) save({ ...state, nickname: nickname?.trim() || null })
}

export function releasePartner() {
  // with other Pokémon in your PC, the first one becomes your partner
  if (box.length) {
    const [next, ...rest] = box
    saveBox(rest)
    save(arriving(next))
  } else save(null)
}

// ---------- Your PC Box: the Pokémon you've caught ----------
// Each is kept just like your partner (level, EXP, moves, bond…), so any of them can become
// your partner — and your partner goes back into the Box. Catch as many of each as you like.

const savedBox = readPref('box', [])
let box = savedBox.map(withAbility)
if (JSON.stringify(box) !== JSON.stringify(savedBox)) writePref('box', box)
const boxListeners = new Set()

function saveBox(next) {
  next = next.map(withBestFriend)
  box = next
  writePref('box', next)
  boxListeners.forEach((listener) => listener(next))
}

export const getBox = () => box

export function subscribeBox(listener) {
  boxListeners.add(listener)
  return () => boxListeners.delete(listener)
}

/** Every Pokémon you own: your partner first, then your Box. */
export const ownedPokemon = () => [state, ...box].filter(Boolean)
export const findOwned = (uid) => ownedPokemon().find((p) => p.uid === uid) ?? null
/**
 * Your starter's type — 'grass' (Bulbasaur's line), 'fire' (Charmander's) or 'water' (Squirtle's) —
 * from the one Pokémon you own that wasn't caught in a ball or gifted; null if it's gone.
 */
export function starterType() {
  const starter = ownedPokemon().find((p) => !p.ball && !p.gift)
  const id = starter?.id ?? 0
  return id >= 1 && id <= 3 ? 'grass' : id >= 4 && id <= 6 ? 'fire' : id >= 7 && id <= 9 ? 'water' : null
}

/**
 * A Pokémon's gender — 'male', 'female' or null (genderless) — from its species' gender rate
 * (dexStats.species[id][6]: chance of being female in eighths, -1 genderless). Your Pokémon keep
 * theirs: it's worked out from their own uid, so it never changes. undefined while unknown.
 */
export function genderOf(p, dexStats) {
  if (p?.gender) return p.gender
  const rate = dexStats?.species?.[p?.id]?.[6]
  if (rate === undefined || rate === null) return undefined
  if (rate < 0) return null
  if (rate === 0) return 'male'
  if (rate >= 8) return 'female'
  let hash = 0
  for (const ch of String(p.uid ?? p.id)) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0
  return hash % 8 < rate ? 'female' : 'male'
}

/** A wild Pokémon was caught: into the Box. `moves` are its move ids. */
export function addCaught(
  { id, form = null, species, level, moves = [], gift = null, held = null, shiny = false, abilitySlot = null, ability = null, nickname = null, special = null, ball = null, affection = 0, ribbons = null },
  now = new Date(),
) {
  // (as many of each species as you like)
  const today = dayOf(now)
  saveBox([
    ...box,
    {
      uid: newUid(),
      id,
      form, // a regional form's Pokémon id (Alolan Rattata…), or null
      gift, // where a Mystery Gift Pokémon came from (its title), or null
      species,
      nickname, // (a special gift's fixed name: Experimentchu)
      chosenOn: today,
      caughtOn: today,
      level,
      exp: 0,
      affection, // (a Friend Ball or Luxury Ball: friendlier from the start)
      lastPet: null,
      streak: 0,
      penalties: 0,
      upsetOn: null,
      lastChange: null,
      moves: moves.slice(0, 4),
      held: held ? [held].flat() : null, // held items it comes with (a Mystery Gift's Pikashunium Z…), or null
      shiny, // a shiny Pokémon (its other colours)
      abilitySlot: abilitySlot ?? randomAbilitySlot(),
      ...(ability ? { ability } : {}), // a special ability (Battle Bond)
      ...(special ? { special } : {}), // a one-of-a-kind Pokémon (Experimentchu: lib/held.js)
      ball: ball ?? (gift ? 'cherish-ball' : 'poke-ball'), // the Poké Ball it was caught in (gifts: a Cherish Ball)
      ...(ribbons ? { ribbons } : {}), // (a legendary's mark: lib/ribbons.js MARKS)
    },
  ])
  return true
}

// Back out of the Box: days spent in the PC don't count as missed visits.
function arriving(p, now = new Date()) {
  const today = dayOf(now)
  const since = p.lastPet ?? p.chosenOn
  const missed = Math.max(0, daysBetween(since, today) - 1)
  return { ...withLevel(p), penalties: Math.floor(missed / 3), lastChange: null }
}

/** What your partner holds (item ids, see lib/held.js). Use giveHeld/takeHeld in bag.js. */
export function setPartnerHeld(items) {
  if (state) save({ ...state, held: items?.length ? items : null })
}

/** Open your partner's next held item slot (bag.js unlockHeldSlot checks and pays for it). */
export function setPartnerSlots(slots) {
  if (state) save({ ...state, slots })
}

/** Change your partner's ability slot (an Ability Capsule or Ability Patch). */
export function setPartnerAbility(slot) {
  if (state) save({ ...state, abilitySlot: slot })
}

/** Change one of your Pokémon (by `uid`, your partner or in the Box): e.g. Zygarde's Forme or ability. */
export function updateOwned(uid, changes) {
  if (state?.uid === uid) save({ ...state, ...changes })
  else if (box.some((p) => p.uid === uid)) saveBox(box.map((p) => (p.uid === uid ? { ...p, ...changes } : p)))
}

/** Evolve one of your Pokémon (an evolution item or Link Cable): 'partner' or a Box index. */
export function evolveOwned(which, to, name, form = null) {
  if (which === 'partner') {
    if (state) save({ ...state, id: to, species: name, form })
  } else if (box[which]) {
    saveBox(box.map((p, i) => (i === which ? { ...p, id: to, species: name, form } : p)))
  }
}

/**
 * Give a ribbon (lib/ribbons.js) to your Pokémon with these `uids` — your partner and/or Box —
 * those that don't have it yet. Returns how many got it.
 */
export function awardRibbon(uids, ribbonId) {
  const wanted = new Set(uids)
  const give = (p) => (wanted.has(p.uid) && !p.ribbons?.includes(ribbonId) ? { ...p, ribbons: [...(p.ribbons ?? []), ribbonId] } : p)
  let given = 0
  if (state && wanted.has(state.uid) && !state.ribbons?.includes(ribbonId)) {
    save(give(state))
    given++
  }
  if (box.some((p) => wanted.has(p.uid) && !p.ribbons?.includes(ribbonId))) {
    given += box.filter((p) => wanted.has(p.uid) && !p.ribbons?.includes(ribbonId)).length
    saveBox(box.map(give))
  }
  return given
}

/** Make the Pokémon at `index` in the Box your partner; your partner goes into the Box. */
export function switchPartner(index) {
  const next = box[index]
  if (!next) return null
  const rest = box.filter((_, i) => i !== index)
  saveBox(state ? [state, ...rest] : rest)
  save(arriving(next))
  return state
}

/** Release Pokémon from the Box (by uid) — gone for good, nothing in return. Returns how many. */
export function releaseOwned(uids) {
  const gone = new Set(uids)
  const before = box.length
  saveBox(box.filter((p) => !gone.has(p.uid)))
  return before - box.length
}

/** Nickname one of your Box Pokémon (empty: its species name again; a special one's name is fixed). */
export function renameOwned(uid, nickname) {
  const p = box.find((b) => b.uid === uid)
  if (!p || p.special) return
  saveBox(box.map((b) => (b.uid === uid ? { ...b, nickname: nickname?.trim() || null } : b)))
}

export const clearChange = () => state?.lastChange && save({ ...state, lastChange: null })

// ---------- Mood ----------

export const MOODS = {
  love: { emoji: '😍', label: 'Loves you', tone: 'positive' },
  happy: { emoji: '😊', label: 'Happy', tone: 'positive' },
  excited: { emoji: '🤩', label: 'Excited', tone: 'positive' },
  playful: { emoji: '😜', label: 'Playful', tone: 'positive' },
  content: { emoji: '🙂', label: 'Relaxed', tone: 'neutral' },
  bored: { emoji: '😐', label: 'Bored', tone: 'neutral' },
  sleepy: { emoji: '😴', label: 'Asleep', tone: 'neutral' },
  lonely: { emoji: '🥺', label: 'Lonely', tone: 'negative' },
  sad: { emoji: '😢', label: 'Sad', tone: 'negative' },
  grumpy: { emoji: '😒', label: 'Grumpy', tone: 'negative' },
  annoyed: { emoji: '😤', label: 'Annoyed', tone: 'negative' },
  angry: { emoji: '😠', label: 'Upset', tone: 'negative' },
  hurt: { emoji: '🤕', label: 'Resting', tone: 'negative' },
}

export const moodTone = (mood) => MOODS[mood]?.tone ?? 'neutral'

export function moodOf(p, now = new Date()) {
  if (!p) return 'content'
  const today = dayOf(now)
  const h = hearts(p.affection)
  if (isResting(p, now)) return 'hurt'
  // the emotion from your last interaction today (or the last battle)
  if (p.emotion && MOODS[p.emotion] && (p.emotionUntil ?? 0) > now.getTime()) return p.emotion
  if (p.upsetOn === today) return 'angry'
  if (p.lastPet === today) return h >= 4 ? 'love' : 'happy'
  const hour = now.getHours()
  if (hour >= 22 || hour < 6) return 'sleepy'
  const missed = Math.max(0, daysBetween(p.lastPet ?? p.chosenOn, today) - 1)
  if (missed >= 3) return 'sad'
  if (missed >= 1 && p.lastPet) return 'lonely'
  return h >= 3 ? 'excited' : 'content'
}

/** One line about how your partner is doing. */
export function moodLine(p, mood) {
  const n = partnerName(p)
  switch (mood) {
    case 'angry':
      return `Zzt… ${n} is upset. You didn’t visit for ${p.lastChange?.missed ?? 3} days, so its affection dropped${p.lastChange?.amount ? ` by ${p.lastChange.amount}` : ''}. Tap it to make up!`
    case 'love':
      return `Bzzt! ${n} adores you! See you again tomorrow!`
    case 'happy':
      return `${n} is happy you came by today! Bzzt!`
    case 'sleepy':
      return `Shh… ${n} is fast asleep. You can still tap it to say hi. Zzz…`
    case 'sad':
      return `Bzzt… ${n} missed you a lot. Tap it to cheer it up!`
    case 'lonely':
      return `${n} was waiting for you! Tap it to say hello. Zzt!`
    case 'excited':
      return `Bzzt! ${n} is excited to see you! Tap it!`
    case 'playful':
      return `${n} is in a playful mood! It wants to go on an adventure! Zzt!`
    case 'bored':
      return `${n} looks a little bored. Maybe an adventure would help? Bzzt.`
    case 'grumpy':
      return `Zzt… ${n} is grumpy right now. It might not listen in battle.`
    case 'annoyed':
      return `Bzzt! ${n} is annoyed. Too much poking! Give it some space for a while.`
    case 'hurt':
      return `${n} is resting with Chansey after that battle. Zzt…`
    default:
      return `${n} is relaxing in your PC box. Tap it to spend time together! Zzt!`
  }
}

// ---------- Interacting (every tap) ----------

const POSITIVE = ['love', 'happy', 'excited', 'playful']
const NEGATIVE_LIGHT = ['grumpy', 'bored', 'lonely']
const OVERDONE = ['annoyed', 'grumpy', 'angry']
const RECENT_MS = 30_000
const TOO_MANY_RECENT = 4 // taps within 30 s
const TOO_MANY_TODAY = 15
// how long an emotion lasts after an interaction (annoyance passes sooner)
const EMOTION_MS = 2 * 60 * 60 * 1000
const ANNOYED_MS = 10 * 60 * 1000
const MAX_ANNOY_LOSS = 5

/**
 * Tap your partner. The first tap of the day is the daily visit (+affection, a happy emotion).
 * Every tap after that changes its emotion — likelier a happy one the closer you are — and too
 * many taps annoy it (−1 affection each, up to −5 a day).
 * Returns { gained, lost, emotion, overdone }.
 */
export function interactPartner(now = new Date(), random = Math.random) {
  if (!state) return { gained: 0, lost: 0, emotion: null, overdone: false }
  const today = dayOf(now)
  const ms = now.getTime()
  const sameDay = state.tapDay === today
  const taps = (sameDay ? state.taps ?? 0 : 0) + 1
  const recent = [...(state.recentTaps ?? []).filter((t) => ms - t < RECENT_MS), ms]
  const annoyLoss = sameDay ? state.annoyLoss ?? 0 : 0
  const h = hearts(state.affection)

  // the daily visit
  if (canPetToday(state, now)) {
    const gained = petPartner(now)
    const emotion = h >= 4 ? 'love' : random() < 0.5 ? 'happy' : 'excited'
    save({ ...state, tapDay: today, taps, recentTaps: recent, annoyLoss, emotion, emotionUntil: ms + EMOTION_MS })
    return { gained, lost: 0, emotion, overdone: false }
  }

  // too much?
  if (recent.length >= TOO_MANY_RECENT || taps > TOO_MANY_TODAY) {
    const lost = annoyLoss < MAX_ANNOY_LOSS && state.affection > 0 ? 1 : 0
    const emotion = OVERDONE[Math.floor(random() * OVERDONE.length)]
    save({
      ...state,
      affection: clamp(state.affection - lost),
      tapDay: today,
      taps,
      recentTaps: recent,
      annoyLoss: annoyLoss + lost,
      emotion,
      emotionUntil: ms + ANNOYED_MS,
    })
    return { gained: 0, lost, emotion, overdone: true }
  }

  // a new emotion, weighted by how close you are
  const weights = [
    ...POSITIVE.map((e) => [e, 1 + h * 0.8 - (e === 'love' && h < 3 ? 1 : 0)]),
    ['content', 1.2],
    ...NEGATIVE_LIGHT.map((e) => [e, Math.max(0.15, 1.6 - h * 0.35)]),
  ].filter(([, w]) => w > 0)
  let roll = random() * weights.reduce((a, [, w]) => a + w, 0)
  const emotion = weights.find(([, w]) => (roll -= w) < 0)?.[0] ?? 'content'
  save({ ...state, tapDay: today, taps, recentTaps: recent, annoyLoss, emotion, emotionUntil: ms + EMOTION_MS })
  return { gained: 0, lost: 0, emotion, overdone: false }
}

/** After a battle: winning cheers it up, losing makes it sad. */
export function battleEmotion(won, now = new Date(), random = Math.random) {
  if (!state) return
  const emotion = won ? (random() < 0.5 ? 'excited' : 'happy') : 'sad'
  save({ ...state, emotion, emotionUntil: now.getTime() + EMOTION_MS })
}

// ---------- Battle effects of affection and emotion ----------

/**
 * How your bond shows in battle:
 * - affection raises the critical-hit rate and speed, more so in a happy (positive) mood;
 * - a negative mood slows it down and makes it disobey sometimes (skips its attack), and it may
 *   refuse to go on an adventure at all.
 */
export function battleMods(p, now = new Date()) {
  const h = hearts(p?.affection ?? 0)
  const mood = moodOf(p, now)
  const tone = moodTone(mood)
  const positive = tone === 'positive'
  const negative = tone === 'negative'
  return {
    mood,
    tone,
    crit: 0.04 + h * 0.02 + (positive ? 0.03 + h * 0.01 : 0),
    speed: 1 + h * 0.04 + (positive ? 0.1 : 0) - (negative ? 0.15 : 0),
    disobey: negative ? (mood === 'annoyed' || mood === 'angry' ? 0.35 : 0.25) : h === 0 ? 0.08 : 0,
    refuse: negative ? 0.4 : 0,
  }
}

// ---------- Resting with Chansey after losing ----------

/** Rest time after losing: 1 minute at Lv. 3, longer the stronger your partner gets. */
export const restSeconds = (level) => Math.round(60 * (1 + (level - START_LEVEL) / 25))

export const isResting = (p = state, now = new Date()) => Boolean(p?.restUntil && p.restUntil > now.getTime())
export const restLeft = (p = state, now = new Date()) => Math.max(0, Math.ceil(((p?.restUntil ?? 0) - now.getTime()) / 1000))

/**
 * Start resting with Chansey. After a Trainer battle: `level` (your team's average) sets the time
 * and `team` ([{ id, shiny }] — the sprites) rests with your partner.
 */
export function startRest(now = new Date(), { level = state?.level, team = null } = {}) {
  if (!state) return 0
  const seconds = restSeconds(level)
  save({ ...state, restUntil: now.getTime() + seconds * 1000, restTotal: seconds, restTeam: team })
  return seconds
}

/** Rest finished: clear it (and the sad face). */
export function finishRest(now = new Date(), { revive = false } = {}) {
  if (!state?.restUntil || (!revive && isResting(state, now))) return false
  save({ ...state, restUntil: null, restTotal: null, restTeam: null, emotion: 'happy', emotionUntil: now.getTime() + EMOTION_MS })
  return true
}

// ---------- What your partner does when you visit ----------

const ACTIONS = [
  { min: 0, emoji: '👀', anim: 'peek', text: '{n} peeks at you curiously.' },
  { min: 1, emoji: '👋', anim: 'hop', text: '{n} waves at you!' },
  { min: 2, emoji: '🎵', anim: 'sway', text: '{n} hums a happy little tune!' },
  { min: 3, emoji: '🍓', anim: 'hop', text: '{n} found a berry and munches it happily!' },
  { min: 4, emoji: '💃', anim: 'dance', text: '{n} does a happy dance for you!' },
  { min: 5, emoji: '💕', anim: 'nuzzle', text: '{n} nuzzles you! You two are best friends!' },
]

/**
 * Sometimes your partner does something when you visit — more often, and nicer things, the
 * closer you are. Returns { emoji, anim, text } or null.
 */
export function visitAction(p, mood, random = Math.random) {
  if (!p || ['angry', 'annoyed', 'sleepy', 'hurt'].includes(mood)) return null
  const h = hearts(p.affection)
  if (random() > 0.25 + h * 0.13) return null
  const unlocked = ACTIONS.filter((a) => a.min <= h)
  // favour the newest things it has learned
  const weights = unlocked.map((a) => 1 + a.min * 1.5)
  let roll = random() * weights.reduce((x, y) => x + y, 0)
  const action = unlocked.find((_, i) => (roll -= weights[i]) < 0) ?? unlocked[unlocked.length - 1]
  return { ...action, text: action.text.replace('{n}', partnerName(p)) }
}
