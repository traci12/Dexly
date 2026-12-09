import { useSyncExternalStore } from 'react'

import { CloudError, cloudUid, firestoreDoc } from './cloud.js'
import { getDexProgress } from './dexProgress.js'
import { championships, getLeague, totalBadges } from './league.js'
import { heldIds } from './held.js'
import { getBox, getPartner, partnerName } from './partner.js'
import { savedDexStats } from './dexStats.js'
import { getTeam, memberOwned } from './team.js'
import { readPref, writePref } from './prefs.js'

// Friends: other Trainers with a Dexly account, found by their Friend Code (12 digits, like
// 1234-5678-9012). Each account has a public Trainer profile in Firestore, profiles/{uid} (name,
// gender, partner, Badges, Pokédex…) and its Friend Code in codes/{code} → { uid }; your friend
// list is private, friends/{uid} → { list: [uid…] } (firestore.rules).
// Friend requests and battle challenges go through each Trainer's inbox, inbox/{uid}/items/{id}
// (id: '<kind>-<sender uid>'; only the sender writes it, only the two of them read or delete it):
//   friend-…  { type: 'request' | 'accepted' | 'removed' } — becoming (or no longer being) friends
//   battle-…  a battle challenge, with the challenger's team
//   ready-…   your challenge was accepted: the live battle (match) to join
//   result-…  (older versions: how your team did when they battled it)
// Live battles: matches/{id} — see "live battles" below.


// ---------- Firestore values ----------
const str = (v) => ({ stringValue: String(v ?? '') })
const int = (v) => ({ integerValue: String(Math.round(Number(v) || 0)) })
const bool = (v) => ({ booleanValue: Boolean(v) })
const arr = (list) => ({ arrayValue: { values: list.map(str) } })
const plain = (fields = {}) =>
  Object.fromEntries(
    Object.entries(fields).map(([k, v]) => [
      k,
      'stringValue' in v
        ? v.stringValue
        : 'integerValue' in v
          ? Number(v.integerValue)
          : 'booleanValue' in v
            ? v.booleanValue
            : 'timestampValue' in v
              ? v.timestampValue
              : 'arrayValue' in v
                ? (v.arrayValue.values ?? []).map((x) => x.stringValue)
                : null,
    ]),
  )

/** A Friend Code for display: 1234-5678-9012. */
export const showCode = (code) => String(code ?? '').replace(/(\d{4})(?=\d)/g, '$1-')
/** What someone typed, as a Friend Code (12 digits), or null. */
export const parseCode = (text) => {
  const digits = String(text ?? '').replace(/\D/g, '')
  return digits.length === 12 ? digits : null
}

// ---------- your friends (kept here too, so the page shows them at once) ----------
let state = {
  friends: readPref('friends', []),
  code: readPref('friendCode', null),
  sent: readPref('friendRequestsSent', []), // [profile] — friend requests you sent, not answered yet
  inbox: [], // { id, type, from, …profile, team? } — friend requests, challenges, results
  challenged: readPref('battlesSent', []), // [uid] — battle challenges you sent, not answered yet
  live: null, // a live friend battle to start (or join) in the Adventure: { id, role: 'host' | 'guest', friend }
}
const listeners = new Set()
const set = (patch) => {
  state = { ...state, ...patch }
  if ('friends' in patch) writePref('friends', state.friends)
  if ('sent' in patch) writePref('friendRequestsSent', state.sent)
  if ('challenged' in patch) writePref('battlesSent', state.challenged)
  listeners.forEach((listener) => listener())
}
/** { friends, code, sent, inbox, challenged, live } — re-renders when it changes. */
export const useFriends = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => state,
  )

const need = () => {
  const uid = cloudUid()
  if (!uid) throw new CloudError('NEED_ACCOUNT')
  return uid
}

/** Your public Trainer profile, from this device's game (what friends see). */
function myProfile(code) {
  const partner = getPartner()
  const league = getLeague()
  return {
    name: str(readPref('trainerName', '') || 'Trainer'),
    gender: str(readPref('trainerGender', '')),
    code: str(code),
    partner: str(partner ? partnerName(partner) : ''),
    partnerId: int(partner ? (partner.form ?? partner.id) : 0),
    partnerShiny: bool(partner?.shiny),
    partnerLevel: int(partner?.level ?? 0),
    badges: int(totalBadges(league)),
    champion: int(championships(league).length),
    dex: int(getDexProgress().caught?.length ?? 0),
    owned: int(getBox().length + (partner ? 1 : 0)),
    updated: { timestampValue: new Date().toISOString() },
  }
}

// a new Friend Code: 12 digits, claimed in codes/{code} (if it's taken, another)
async function claimCode(uid) {
  for (let tries = 0; tries < 5; tries++) {
    const code = String(Math.floor(1e11 + Math.random() * 9e11))
    try {
      await firestoreDoc(`codes/${code}`, { method: 'PATCH', fields: { uid: str(uid) }, ifMissing: true })
      return code
    } catch (e) {
      if (tries === 4) throw e
    }
  }
  return null
}

/**
 * Signed in: make sure you have a Friend Code and your profile is up to date, and load your friend
 * list (each friend's latest profile). Returns { code, friends }.
 */
export async function syncFriends() {
  const uid = need()
  const mine = await firestoreDoc(`profiles/${uid}`)
  let code = mine?.fields?.code?.stringValue || null
  if (!code) code = await claimCode(uid)
  await firestoreDoc(`profiles/${uid}`, { method: 'PATCH', fields: myProfile(code) })
  const list = await firestoreDoc(`friends/${uid}`)
  const uids = plain(list?.fields).list ?? []
  const friends = (
    await Promise.all(
      uids.map(async (id) => {
        const doc = await firestoreDoc(`profiles/${id}`).catch(() => null)
        return doc ? { uid: id, ...plain(doc.fields) } : null
      }),
    )
  ).filter(Boolean)
  set({ friends, code })
  writePref('friendCode', code)
  const news = await readInbox(uid)
  return { code, friends: state.friends, news }
}

/** The Trainer with this Friend Code (their profile), or null. */
export async function findByCode(text) {
  need()
  const code = parseCode(text)
  if (!code) throw new CloudError('BAD_CODE')
  const entry = await firestoreDoc(`codes/${code}`)
  const uid = entry?.fields?.uid?.stringValue
  if (!uid) return null
  const doc = await firestoreDoc(`profiles/${uid}`)
  return doc ? { uid, ...plain(doc.fields) } : null
}

const saveList = (uid, uids) => firestoreDoc(`friends/${uid}`, { method: 'PATCH', fields: { list: arr(uids) } })
const card = (p) => ({
  name: p.name ?? '',
  gender: p.gender ?? '',
  code: p.code ?? '',
  partner: p.partner ?? '',
  partnerId: p.partnerId ?? 0,
  partnerShiny: Boolean(p.partnerShiny),
  partnerLevel: p.partnerLevel ?? 0,
  badges: p.badges ?? 0,
  champion: p.champion ?? 0,
  dex: p.dex ?? 0,
  updated: p.updated ?? null,
})
// your Trainer card, Firestore-typed, for an inbox item (who it's from)
const fromMe = (uid, extra = {}) => {
  const me = myProfile(state.code)
  return { from: str(uid), ...me, ...extra }
}
const send = (to, kind, uid, fields) => firestoreDoc(`inbox/${to}/items/${kind}-${uid}`, { method: 'PATCH', fields })
const drop = (to, id) => firestoreDoc(`inbox/${to}/items/${id}`, { method: 'DELETE' }).catch(() => null)

/**
 * Your inbox: answers to your friend requests and challenges are applied (accepted → a new friend;
 * removed → gone from your list), and what needs you — friend requests, challenges, battles ready,
 * results — is kept for the Friends tab. Returns the news ([{ kind, profile, won? }]) to tell you.
 */
async function readInbox(uid) {
  const listed = await firestoreDoc(`inbox/${uid}/items`)
  const items = (listed?.documents ?? []).map((d) => {
    const f = plain(d.fields)
    let team = null
    try {
      team = f.team ? JSON.parse(f.team) : null
    } catch {
      team = null
    }
    return { ...f, id: d.name.split('/').pop(), uid: f.from, team }
  })
  const news = []
  let friends = state.friends
  let sent = state.sent
  const keep = []
  for (const item of items) {
    const kind = item.id.split('-')[0]
    if (kind === 'friend' && item.type === 'accepted') {
      // they accepted your friend request
      if (!friends.some((f) => f.uid === item.uid)) friends = [...friends, { uid: item.uid, ...card(item) }]
      sent = sent.filter((p) => p.uid !== item.uid)
      news.push({ kind: 'accepted', profile: item })
      await drop(uid, item.id)
    } else if (kind === 'friend' && item.type === 'removed') {
      friends = friends.filter((f) => f.uid !== item.uid)
      sent = sent.filter((p) => p.uid !== item.uid)
      await drop(uid, item.id)
    } else if (kind === 'friend' && item.type === 'request' && sent.some((p) => p.uid === item.uid)) {
      // you both sent requests: you're friends
      if (!friends.some((f) => f.uid === item.uid)) friends = [...friends, { uid: item.uid, ...card(item) }]
      sent = sent.filter((p) => p.uid !== item.uid)
      await send(item.uid, 'friend', uid, fromMe(uid, { type: str('accepted') }))
      news.push({ kind: 'accepted', profile: item })
      await drop(uid, item.id)
    } else if (kind === 'result') {
      news.push({ kind: 'result', profile: item, won: item.won })
      await drop(uid, item.id)
    } else keep.push(item)
  }
  if (friends !== state.friends) await saveList(uid, friends.map((f) => f.uid))
  const answered = keep.filter((i) => i.id.startsWith('ready-')).map((i) => i.uid)
  set({ friends, sent, inbox: keep, challenged: state.challenged.filter((u) => !answered.includes(u)) })
  return news
}

// ---------- checking for news while the app is open ----------
const NOTIFIED_KEY = 'dexly-friend-notified' // (sessionStorage: inbox items already announced)
let notified = new Set()
try {
  notified = new Set(JSON.parse(sessionStorage.getItem(NOTIFIED_KEY) ?? '[]'))
} catch {
  notified = new Set()
}
/**
 * Check your inbox now (quick: just the inbox, not every friend's card). Answers are applied as
 * in syncFriends; returns what's new to tell you, once each: [{ kind: 'request' | 'challenge' |
 * 'ready' | 'accepted' | 'result', profile, won? }].
 */
export async function checkInbox() {
  const uid = cloudUid()
  if (!uid) return []
  const alerts = await readInbox(uid)
  for (const item of state.inbox) {
    const key = `${item.id}@${item.updated ?? ''}`
    if (notified.has(key)) continue
    notified.add(key)
    const kind = item.id.startsWith('battle-') ? 'challenge' : item.id.startsWith('ready-') ? 'ready' : item.type === 'request' ? 'request' : null
    if (kind) alerts.push({ kind, profile: item })
  }
  try {
    sessionStorage.setItem(NOTIFIED_KEY, JSON.stringify([...notified].slice(-200)))
  } catch {
    // (not remembered: it may be announced again)
  }
  return alerts
}

/** Send a friend request (to the Trainer from findByCode). They're your friend once they accept. */
export async function addFriend(profile) {
  const uid = need()
  if (profile.uid === uid) throw new CloudError('SELF')
  if (state.friends.some((f) => f.uid === profile.uid)) throw new CloudError('ALREADY')
  if (state.sent.some((p) => p.uid === profile.uid)) throw new CloudError('ALREADY_SENT')
  // (they already asked you: accept it instead)
  const theirs = state.inbox.find((i) => i.id === `friend-${profile.uid}`)
  if (theirs) return acceptFriend(theirs)
  await send(profile.uid, 'friend', uid, fromMe(uid, { type: str('request') }))
  set({ sent: [...state.sent, { uid: profile.uid, ...card(profile) }] })
}
/** Take back a friend request you sent. */
export async function cancelRequest(friendUid) {
  const uid = need()
  await drop(friendUid, `friend-${uid}`)
  set({ sent: state.sent.filter((p) => p.uid !== friendUid) })
}
/** Accept a friend request (an inbox item): you're friends, on both lists. */
export async function acceptFriend(item) {
  const uid = need()
  const friends = state.friends.some((f) => f.uid === item.uid) ? state.friends : [...state.friends, { uid: item.uid, ...card(item) }]
  await saveList(uid, friends.map((f) => f.uid))
  await send(item.uid, 'friend', uid, fromMe(uid, { type: str('accepted') }))
  await drop(uid, item.id)
  set({ friends, inbox: state.inbox.filter((i) => i.id !== item.id) })
}
/** Decline a friend request. */
export async function declineFriend(item) {
  const uid = need()
  await drop(uid, item.id)
  set({ inbox: state.inbox.filter((i) => i.id !== item.id) })
}
/** Remove a friend — from both lists. */
export async function removeFriend(friendUid) {
  const uid = need()
  const friends = state.friends.filter((f) => f.uid !== friendUid)
  await saveList(uid, friends.map((f) => f.uid))
  await send(friendUid, 'friend', uid, fromMe(uid, { type: str('removed') })).catch(() => null)
  set({ friends })
}

// ---------- friend battles ----------
/** Your team as it battles (your Team — or your partner alone), for a friend to battle against. */
export function teamSnapshot() {
  const dexStats = savedDexStats()
  const owned = getTeam()
    .map((m) => memberOwned(m))
    .filter(Boolean)
  const list = owned.length ? owned : [getPartner()].filter(Boolean)
  return list.slice(0, 6).map((p) => {
    const shape = p.form ?? p.id
    return {
      speciesId: p.id,
      form: p.form ?? null,
      shape,
      name: partnerName(p),
      level: p.level ?? 50,
      types: dexStats?.types?.[shape] ?? dexStats?.types?.[p.id] ?? ['normal'],
      held: heldIds(p),
      abilitySlot: p.abilitySlot ?? 1,
      ...(p.ability ? { ability: p.ability } : {}),
      ...(p.moves?.length ? { moveSet: p.moves.slice(0, 4) } : {}),
      shiny: Boolean(p.shiny),
    }
  })
}
/** Challenge a friend to a live battle: your team goes with it; the battle starts once they accept. */
export async function challengeFriend(friend) {
  const uid = need()
  await send(friend.uid, 'battle', uid, fromMe(uid, { team: str(JSON.stringify(teamSnapshot())) }))
  set({ challenged: [...new Set([...state.challenged, friend.uid])] })
}

// ---------- live battles ----------
// The Trainer who accepts a challenge hosts the battle: matches/{id} holds both Trainers and both
// teams, then the battle itself as the host's game plays it — `state` (JSON, the host's side as
// 'partner'), the `events` of the last step and its number, `step`. Each step, both players choose
// (after a knock-out: whoever lost a Pokémon chooses the next); the other player's choice goes to
// matches/{id}/choices/{uid} → { step, action }. The host waits for it, plays the turn by speed and
// priority, and writes the new step; the other player waits for that and sees it from their side.
const json = (text, fallback) => {
  try {
    return text ? JSON.parse(text) : fallback
  } catch {
    return fallback
  }
}
const matchOf = (doc) => {
  if (!doc) return null
  const f = plain(doc.fields)
  return {
    ...f,
    hostTeam: json(f.hostTeam, []),
    guestTeam: json(f.guestTeam, []),
    state: json(f.state, null),
    events: json(f.events, []),
  }
}

/**
 * Accept a challenge (an inbox item): a live battle starts — you host it (your team against
 * theirs), and they're told to join.
 */
export async function acceptChallenge(item) {
  const uid = need()
  const me = myProfile(state.code)
  const id = `${uid.slice(0, 10)}-${item.uid.slice(0, 10)}-${Date.now().toString(36)}`
  await firestoreDoc(`matches/${id}`, {
    method: 'PATCH',
    ifMissing: true,
    fields: {
      host: str(uid),
      guest: str(item.uid),
      hostName: me.name,
      guestName: str(item.name || 'Trainer'),
      hostGender: me.gender,
      guestGender: str(item.gender ?? ''),
      hostTeam: str(JSON.stringify(teamSnapshot())),
      guestTeam: str(JSON.stringify(item.team ?? [])),
      status: str('starting'),
      step: int(0),
      state: str(''),
      events: str('[]'),
      winner: str(''),
      updated: { timestampValue: new Date().toISOString() },
    },
  })
  await send(item.uid, 'ready', uid, fromMe(uid, { match: str(id) }))
  await drop(uid, item.id)
  set({ inbox: state.inbox.filter((i) => i.id !== item.id), live: { id, role: 'host', friend: { uid: item.uid, ...card(item) } } })
}
/** Decline a challenge. */
export async function declineChallenge(item) {
  const uid = need()
  await drop(uid, item.id)
  set({ inbox: state.inbox.filter((i) => i.id !== item.id) })
}
/** Your challenge was accepted (a 'ready' item): join the live battle. False if it's an old one. */
export async function battleReady(item) {
  const uid = need()
  // (already joined — from the Friends tab or Rotom's notice)
  if (!state.inbox.some((i) => i.id === item.id)) return Boolean(item.match)
  await drop(uid, item.id)
  set({
    inbox: state.inbox.filter((i) => i.id !== item.id),
    live: item.match ? { id: item.match, role: 'guest', friend: { uid: item.uid, ...card(item) } } : state.live,
  })
  return Boolean(item.match)
}
/** The live battle waiting to start in the Adventure (taken once), or null. */
export function takeLive() {
  const live = state.live
  if (live) set({ live: null })
  return live
}
/** A live battle (matches/{id}); `mask`: just these fields (e.g. ['step', 'status']). Null if gone. */
export async function readMatch(id, mask = null) {
  return matchOf(await firestoreDoc(`matches/${id}`, mask ? { mask } : {}))
}
/** The host writes the battle's next step: { status, step, state, events, winner } (any of them). */
export async function writeMatch(id, patch) {
  const fields = { updated: { timestampValue: new Date().toISOString() } }
  if ('status' in patch) fields.status = str(patch.status)
  if ('step' in patch) fields.step = int(patch.step)
  if ('state' in patch) fields.state = str(JSON.stringify(patch.state))
  if ('events' in patch) fields.events = str(JSON.stringify(patch.events))
  if ('winner' in patch) fields.winner = str(patch.winner)
  await firestoreDoc(`matches/${id}`, { method: 'PATCH', fields, mask: Object.keys(fields) })
}
/** Your choice for a step of a live battle: { move, mega, z, gmax, tera } | { switchTo } | { forfeit }. */
export async function sendChoice(id, step, action) {
  const uid = need()
  await firestoreDoc(`matches/${id}/choices/${uid}`, {
    method: 'PATCH',
    fields: { from: str(uid), step: int(step), action: str(JSON.stringify(action ?? {})) },
  })
}
/** A player's latest choice in a live battle: { step, action }, or null. */
export async function readChoice(id, uid) {
  const doc = await firestoreDoc(`matches/${id}/choices/${uid}`)
  if (!doc) return null
  const f = plain(doc.fields)
  return { step: f.step, action: json(f.action, {}) }
}
