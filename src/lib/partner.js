import { readPref, writePref } from './prefs.js'

// Your partner Pokémon, kept in the PC (saved on the device).
//
// Affection 0–100 (shown as 0–5 hearts). Tapping your partner raises it once per day (+10, +5
// more on a 3-day streak). Missing 3 days in a row lowers it (−15), and again for every further
// 3 days missed. Its mood (emoji) comes from affection, today's visit, missed days and the time.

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

// Partners chosen before levels existed start at Lv. 3 too.
const withLevel = (p) => (p ? { level: START_LEVEL, exp: 0, ...p } : p)

let state = withLevel(readPref('partner', null))
const listeners = new Set()

function save(next) {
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
    id: starter.id,
    species: starter.name,
    nickname: nickname?.trim() || null,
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
export function gainExp(amount) {
  if (!state || amount <= 0) return { levelsGained: 0, level: state?.level ?? START_LEVEL, evolved: null }
  let { level, exp, id, species } = state
  const startLevel = level
  exp += Math.round(amount)
  while (level < MAX_LEVEL && exp >= expToNext(level)) {
    exp -= expToNext(level)
    level += 1
  }
  if (level >= MAX_LEVEL) exp = 0
  let evolved = null
  // (several levels at once could pass two evolution levels)
  while (EVOLUTIONS[id] && level >= EVOLUTIONS[id].at) {
    evolved = { from: evolved?.from ?? species, to: EVOLUTIONS[id].name }
    species = EVOLUTIONS[id].name
    id = EVOLUTIONS[id].to
  }
  save({ ...state, level, exp, id, species })
  return { levelsGained: level - startLevel, level, evolved }
}

export function renamePartner(nickname) {
  if (state) save({ ...state, nickname: nickname?.trim() || null })
}

export function releasePartner() {
  save(null)
}

export const clearChange = () => state?.lastChange && save({ ...state, lastChange: null })

// ---------- Mood ----------

export const MOODS = {
  love: { emoji: '😍', label: 'Loves you' },
  happy: { emoji: '😊', label: 'Happy' },
  excited: { emoji: '🤩', label: 'Excited' },
  content: { emoji: '🙂', label: 'Relaxed' },
  lonely: { emoji: '🥺', label: 'Lonely' },
  sad: { emoji: '😢', label: 'Sad' },
  angry: { emoji: '😠', label: 'Upset' },
  sleepy: { emoji: '😴', label: 'Asleep' },
}

export function moodOf(p, now = new Date()) {
  if (!p) return 'content'
  const today = dayOf(now)
  const h = hearts(p.affection)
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
    default:
      return `${n} is relaxing in your PC box. Tap it to spend time together! Zzt!`
  }
}

// ---------- What your partner does when you visit ----------

const ACTIONS = [
  { min: 0, emoji: '👀', anim: 'peek', text: '{n} peeks at you curiously.' },
  { min: 1, emoji: '👋', anim: 'hop', text: '{n} waves at you!' },
  { min: 2, emoji: '🎵', anim: 'sway', text: '{n} hums a happy little tune!' },
  { min: 3, emoji: '🍓', anim: 'hop', text: '{n} found a berry and gives it to you!' },
  { min: 4, emoji: '💃', anim: 'dance', text: '{n} does a happy dance for you!' },
  { min: 5, emoji: '💕', anim: 'nuzzle', text: '{n} nuzzles you! You two are best friends!' },
]

/**
 * Sometimes your partner does something when you visit — more often, and nicer things, the
 * closer you are. Returns { emoji, anim, text } or null.
 */
export function visitAction(p, mood, random = Math.random) {
  if (!p || mood === 'angry' || mood === 'sleepy') return null
  const h = hearts(p.affection)
  if (random() > 0.25 + h * 0.13) return null
  const unlocked = ACTIONS.filter((a) => a.min <= h)
  // favour the newest things it has learned
  const weights = unlocked.map((a) => 1 + a.min * 1.5)
  let roll = random() * weights.reduce((x, y) => x + y, 0)
  const action = unlocked.find((_, i) => (roll -= weights[i]) < 0) ?? unlocked[unlocked.length - 1]
  return { ...action, text: action.text.replace('{n}', partnerName(p)) }
}
