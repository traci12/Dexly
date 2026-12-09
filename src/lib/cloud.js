import { useSyncExternalStore } from 'react'

// Cloud save: a Dexly account (Firebase Authentication, email + password) and your save in
// Firestore — over their REST APIs, no SDK. Registering is verify-first: you choose your email and
// password, Rotom emails you a verification link, and only once you've opened it (your email is
// confirmed) is the account ready — then your save can go to the cloud. Sign in with email +
// password on any device.
// Your save: every `dexly:pref:*` key in localStorage (your partner, Box, bag, badges, Pokédex…)
// in one Firestore document, saves/{uid} (readable and writable only by you, with your email
// verified: firestore.rules). The session lives in `dexly:cloud:*` (never backed up).

const FALLBACK = { apiKey: 'AIzaSyCu10v3VsLQ_4_3HVUIhONVTJMLpBS6hTs', projectId: 'dexly-web' }
const SESSION_KEY = 'dexly:cloud:session'
const PREF_PREFIX = 'dexly:pref:'
const MAX_BYTES = 950_000 // (a Firestore document holds up to 1 MiB)

// The Firebase web config: Firebase Hosting serves it at /__/firebase/init.json (elsewhere — local
// testing — the project's own values)
let configPromise = null
const config = () =>
  (configPromise ??= fetch('/__/firebase/init.json')
    .then((r) => (r.ok ? r.json() : FALLBACK))
    .then((c) => (c?.apiKey && c?.projectId ? c : FALLBACK))
    .catch(() => FALLBACK))

// ---------- errors, in Rotom's words ----------
const MESSAGES = {
  EMAIL_EXISTS: 'That email already has an account — sign in instead.',
  EMAIL_NOT_FOUND: 'No account with that email and password.',
  INVALID_PASSWORD: 'No account with that email and password.',
  INVALID_LOGIN_CREDENTIALS: 'No account with that email and password.',
  INVALID_EMAIL: 'That doesn’t look like an email address.',
  MISSING_EMAIL: 'Type your email first.',
  INVALID_OOB_CODE: 'That link has already been used or isn’t valid. Ask for a new one.',
  EXPIRED_OOB_CODE: 'That link has expired. Ask for a new one.',
  USER_DISABLED: 'This account has been turned off.',
  TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many tries — wait a bit and try again.',
  CREDENTIAL_TOO_OLD_LOGIN_AGAIN: 'Please sign in again first.',
  TOKEN_EXPIRED: 'Please sign in again.',
  INVALID_ID_TOKEN: 'Please sign in again.',
  USER_NOT_FOUND: 'Please sign in again.',
  OPERATION_NOT_ALLOWED: 'Email sign-in isn’t switched on for Dexly yet (Firebase console → Authentication).',
  EMAIL_NOT_VERIFIED: 'Verify your email first — open the link Rotom sent you.',
  CONFIGURATION_NOT_FOUND: 'Dexly accounts aren’t set up yet (Firebase console → Authentication).',
  UNAUTHORIZED_DOMAIN: 'This website isn’t allowed to send Dexly sign-in links.',
  PERMISSION_DENIED: 'The cloud said no — its security rules may not be set up yet.',
  DATABASE_MISSING: 'The cloud save storage isn’t set up yet (Firebase console → Firestore).',
  TOO_BIG: 'Your save is too big for one backup.',
  NEED_ACCOUNT: 'Sign in to your Dexly account first (Trainer page → Cloud save).',
  BAD_CODE: 'A Friend Code has 12 digits, like 1234-5678-9012.',
  SELF: 'That’s your own Friend Code!',
  ALREADY: 'You’re already friends!',
  ALREADY_SENT: 'You already sent them a friend request — waiting for them to accept.',
  OFFLINE: 'No connection — check your internet and try again.',
}
export class CloudError extends Error {
  constructor(code) {
    super(MESSAGES[code] ?? `Something went wrong (${code}).`)
    this.code = code
  }
}
const codeOf = (message = '') => {
  const code = String(message).split(/[ :]/)[0]
  return code.startsWith('WEAK_PASSWORD') ? 'WEAK_PASSWORD' : code
}
MESSAGES.WEAK_PASSWORD = 'Pick a stronger password — at least 6 characters.'

async function call(url, body, init = {}) {
  let res
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      ...init,
    })
  } catch {
    throw new CloudError('OFFLINE')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const message = data?.error?.message ?? data?.error?.status ?? `HTTP_${res.status}`
    if (/database .*does not exist/i.test(message)) throw new CloudError('DATABASE_MISSING')
    if (res.status === 404 && init.method === 'GET') return null // (no backup yet)
    throw new CloudError(data?.error?.status === 'PERMISSION_DENIED' ? 'PERMISSION_DENIED' : codeOf(message))
  }
  return data
}
const auth = async (method, body) => {
  const { apiKey } = await config()
  return call(`https://identitytoolkit.googleapis.com/v1/accounts:${method}?key=${apiKey}`, body)
}

// ---------- your session (this device) ----------
const read = (storage, key) => {
  try {
    return JSON.parse(storage.getItem(key))
  } catch {
    return null
  }
}
const write = (storage, key, value) => {
  try {
    if (value === null) storage.removeItem(key)
    else storage.setItem(key, JSON.stringify(value))
  } catch {
    // (storage unavailable: it just won't be remembered)
  }
}
let state = {
  session: read(localStorage, SESSION_KEY), // { uid, email, idToken, refreshToken, expiresAt, verified, lastBackup }
}
const listeners = new Set()
const set = (patch) => {
  state = { ...state, ...patch }
  if ('session' in patch) write(localStorage, SESSION_KEY, state.session)
  listeners.forEach((listener) => listener())
}
/** { session } — re-renders when it changes. */
export const useCloud = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => state,
  )

const startSession = (data, extra = {}) =>
  set({
    session: {
      ...state.session,
      uid: data.localId,
      email: data.email ?? state.session?.email,
      idToken: data.idToken,
      refreshToken: data.refreshToken,
      expiresAt: Date.now() + (Number(data.expiresIn) || 3600) * 1000 - 60_000,
      ...extra,
    },
  })

// a fresh ID token (they last an hour; `force`: now — e.g. to pick up a just-verified email)
async function idToken(force = false) {
  const s = state.session
  if (!s) throw new CloudError('TOKEN_EXPIRED')
  if (!force && s.expiresAt > Date.now()) return s.idToken
  const { apiKey } = await config()
  let res
  try {
    res = await fetch(`https://securetoken.googleapis.com/v1/token?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(s.refreshToken)}`,
    })
  } catch {
    throw new CloudError('OFFLINE')
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    signOut()
    throw new CloudError(codeOf(data?.error?.message) || 'TOKEN_EXPIRED')
  }
  set({
    session: {
      ...s,
      idToken: data.id_token,
      refreshToken: data.refresh_token,
      expiresAt: Date.now() + (Number(data.expires_in) || 3600) * 1000 - 60_000,
    },
  })
  return data.id_token
}

// ---------- registering: verify your email first ----------
const VERIFIED_KEY = 'dexly-cloud-verified' // (sessionStorage: arrived back from the verification link)
// (canHandleCodeInApp: the link brings its code to Dexly, which verifies the email itself — see
// captureEmailLink / applyVerifyCode — rather than relying on Firebase's own page)
const verifyLink = () =>
  auth('sendOobCode', {
    requestType: 'VERIFY_EMAIL',
    idToken: state.session.idToken,
    continueUrl: `${window.location.origin}/?cloud=verified`,
    canHandleCodeInApp: true,
  })

/**
 * Register: your account is made with your email and password, and Rotom emails you a link —
 * it's ready once you've opened it (session.verified).
 */
export async function register(email, password) {
  const data = await auth('signUp', { email: email.trim(), password, returnSecureToken: true })
  startSession(data, { verified: false, lastBackup: null })
  await verifyLink()
}
/** Send the verification link again. */
export const resendVerify = async () => {
  await idToken()
  await verifyLink()
}
/** Has your email been verified yet? (true: your account is ready) */
export async function checkVerified() {
  const token = await idToken(true) // (a fresh token knows about the verification)
  const look = await auth('lookup', { idToken: token })
  const verified = Boolean(look?.users?.[0]?.emailVerified)
  set({ session: { ...state.session, verified } })
  return verified
}
const ACTION_KEY = 'dexly-cloud-action' // (sessionStorage: an email link's action to finish here)
/**
 * Opened from one of Rotom's emails: on to the Trainer page to finish it there. Either Dexly
 * handles the link itself (the email templates' action URL is Dexly: ?mode=verifyEmail|resetPassword
 * &oobCode=…) or Firebase's page did and sent you back (?cloud=verified). Call once, at start-up.
 */
export function captureEmailLink() {
  if (typeof window === 'undefined') return false
  const url = new URL(window.location.href)
  const mode = url.searchParams.get('mode')
  const oobCode = url.searchParams.get('oobCode')
  if (oobCode && (mode === 'verifyEmail' || mode === 'resetPassword')) write(sessionStorage, ACTION_KEY, { mode, oobCode })
  else if (url.searchParams.get('cloud') === 'verified') write(sessionStorage, VERIFIED_KEY, true)
  else return false
  window.history.replaceState(null, '', `${window.location.pathname}#/trainer`)
  return true
}
/** An email link's action waiting to be finished here ({ mode, oobCode }), asked once — or null. */
export function takeEmailAction() {
  const action = read(sessionStorage, ACTION_KEY)
  write(sessionStorage, ACTION_KEY, null)
  return action
}
/** Verify your email with the code from Rotom's link (Dexly does it itself). Returns the email. */
export async function applyVerifyCode(oobCode) {
  const data = await auth('update', { oobCode })
  if (state.session) await checkVerified().catch(() => null)
  return data.email ?? state.session?.email ?? ''
}
/** Choose a new password with the code from a reset link. Returns the email. */
export async function applyNewPassword(oobCode, newPassword) {
  const data = await auth('resetPassword', { oobCode, newPassword })
  return data.email ?? ''
}
/** Did you just come back from the verification link? (asks once) */
export function cameFromVerify() {
  const yes = read(sessionStorage, VERIFIED_KEY)
  write(sessionStorage, VERIFIED_KEY, null)
  return Boolean(yes)
}

// ---------- signing in ----------
/** Sign in. Returns { verified } (false: verify your email first — the link can be sent again). */
export async function signIn(email, password) {
  const data = await auth('signInWithPassword', { email: email.trim(), password, returnSecureToken: true })
  const look = await auth('lookup', { idToken: data.idToken }).catch(() => null)
  const verified = Boolean(look?.users?.[0]?.emailVerified)
  startSession(data, { verified, lastBackup: null })
  return { verified }
}
export const resetPassword = (email) => auth('sendOobCode', { requestType: 'PASSWORD_RESET', email: email.trim() })
export const signOut = () => set({ session: null })

// ---------- Firestore documents (friends, profiles…) ----------
/** The signed-in account's uid, or null. */
export const cloudUid = () => (state.session?.verified ? state.session.uid : null)
/**
 * A Firestore document (`path`, e.g. 'profiles/abc'): GET (null if there's none), PATCH (`fields`,
 * Firestore-typed; `ifMissing`: only if it doesn't exist yet) or DELETE — as you. `mask`: field
 * names — a GET of just those, or a PATCH that changes just those.
 */
export async function firestoreDoc(path, { method = 'GET', fields = null, ifMissing = false, mask = null } = {}) {
  const { projectId, apiKey } = await config()
  // (mask: just these fields — a GET's, or a PATCH that changes only them)
  const only = (mask ?? []).map((f) => `&${method === 'GET' ? 'mask' : 'updateMask'}.fieldPaths=${f}`).join('')
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/${path}?key=${apiKey}${ifMissing ? '&currentDocument.exists=false' : ''}${only}`
  return call(url, fields ? { fields } : undefined, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await idToken()}` },
  })
}

// ---------- your save ----------
const docUrl = async () => {
  const { projectId, apiKey } = await config()
  return `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/saves/${state.session.uid}?key=${apiKey}`
}
/** Everything Dexly keeps on this device (your game) — what a backup holds. */
export function localSave() {
  const data = {}
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(PREF_PREFIX)) data[key] = localStorage.getItem(key)
  } catch {
    // (storage unavailable)
  }
  return data
}
const summaryOf = (data) => {
  const get = (k) => {
    try {
      return JSON.parse(data[PREF_PREFIX + k])
    } catch {
      return null
    }
  }
  const box = get('box') ?? []
  return { trainer: get('trainerName') ?? '', pokemon: box.length + (get('partner') ? 1 : 0) }
}

/** Back up this device's save to your account. Returns { savedAt, trainer, pokemon }. */
export async function backup() {
  const data = localSave()
  const text = JSON.stringify(data)
  if (new Blob([text]).size > MAX_BYTES) throw new CloudError('TOO_BIG')
  const savedAt = new Date().toISOString()
  const summary = summaryOf(data)
  await call(
    await docUrl(),
    {
      fields: {
        data: { stringValue: text },
        savedAt: { timestampValue: savedAt },
        trainer: { stringValue: summary.trainer },
        pokemon: { integerValue: String(summary.pokemon) },
        app: { stringValue: typeof __APP_VERSION__ === 'undefined' ? '' : __APP_VERSION__ },
      },
    },
    { method: 'PATCH', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await idToken()}` } },
  )
  set({ session: { ...state.session, lastBackup: savedAt } })
  return { savedAt, ...summary }
}

/** Your account's backup: { data, savedAt, trainer, pokemon } — or null if there's none yet. */
export async function fetchBackup() {
  const doc = await call(await docUrl(), undefined, {
    method: 'GET',
    headers: { Authorization: `Bearer ${await idToken()}` },
  })
  if (!doc?.fields?.data) return null
  const f = doc.fields
  let data = {}
  try {
    data = JSON.parse(f.data.stringValue)
  } catch {
    return null
  }
  const savedAt = f.savedAt?.timestampValue ?? null
  if (savedAt && !state.session.lastBackup) set({ session: { ...state.session, lastBackup: savedAt } })
  return { data, savedAt, trainer: f.trainer?.stringValue ?? '', pokemon: Number(f.pokemon?.integerValue ?? 0) }
}

/** Put a backup on this device (replacing what's here), then reload into it. */
export function restore(save) {
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(PREF_PREFIX)) localStorage.removeItem(key)
    for (const [key, value] of Object.entries(save.data)) if (key.startsWith(PREF_PREFIX)) localStorage.setItem(key, value)
  } catch {
    throw new CloudError('TOO_BIG')
  }
  window.location.reload()
}
