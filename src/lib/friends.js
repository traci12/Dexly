import { useSyncExternalStore } from 'react'

import { CloudError, cloudUid, firestoreDoc } from './cloud.js'
import { getDexProgress } from './dexProgress.js'
import { championships, getLeague, totalBadges } from './league.js'
import { getBox, getPartner, partnerName } from './partner.js'
import { readPref, writePref } from './prefs.js'

// Friends: other Trainers with a Dexly account, added by their Friend Code (12 digits, like
// 1234-5678-9012). Each account has a public Trainer profile in Firestore, profiles/{uid} (name,
// gender, partner, Badges, Pokédex…) and its Friend Code in codes/{code} → { uid }; your friend
// list is private, friends/{uid} → { list: [uid…] } (firestore.rules).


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
let state = { friends: readPref('friends', []), code: readPref('friendCode', null) }
const listeners = new Set()
const set = (patch) => {
  state = { ...state, ...patch }
  if ('friends' in patch) writePref('friends', state.friends)
  listeners.forEach((listener) => listener())
}
/** { friends: [profile…], code } — re-renders when it changes. */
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
  return { code, friends }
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

/** Add a friend (their profile, from findByCode). */
export async function addFriend(profile) {
  const uid = need()
  if (profile.uid === uid) throw new CloudError('SELF')
  if (state.friends.some((f) => f.uid === profile.uid)) throw new CloudError('ALREADY')
  const friends = [...state.friends, profile]
  await saveList(
    uid,
    friends.map((f) => f.uid),
  )
  set({ friends })
}

/** Remove a friend. */
export async function removeFriend(friendUid) {
  const uid = need()
  const friends = state.friends.filter((f) => f.uid !== friendUid)
  await saveList(
    uid,
    friends.map((f) => f.uid),
  )
  set({ friends })
}
