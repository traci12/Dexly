import { useSyncExternalStore } from 'react'

// Cloud save: a Dexly account (Firebase Authentication, email) and your save in Firestore — over
// their REST APIs, no SDK. Registering is verify-first: Rotom emails you a sign-in link, and only
// once you've opened it (your email is confirmed) do you create the account by choosing a
// password. After that you sign in with email + password on any device.
// Your save: every `dexly:pref:*` key in localStorage (your partner, Box, bag, badges, Pokédex…)
// in one Firestore document, saves/{uid}. The session lives in `dexly:cloud:*` (never backed up).

const FALLBACK = { apiKey: 'AIzaSyCu10v3VsLQ_4_3HVUIhONVTJMLpBS6hTs', projectId: 'dexly-web' }
const SESSION_KEY = 'dexly:cloud:session'
const EMAIL_KEY = 'dexly:cloud:email' // (the email a verification link was sent to, on this device)
const LINK_KEY = 'dexly-cloud-link' // (sessionStorage: the sign-in link you arrived with)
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
  CONFIGURATION_NOT_FOUND: 'Dexly accounts aren’t set up yet (Firebase console → Authentication).',
  UNAUTHORIZED_DOMAIN: 'This website isn’t allowed to send Dexly sign-in links.',
  PERMISSION_DENIED: 'The cloud said no — its security rules may not be set up yet.',
  DATABASE_MISSING: 'The cloud save storage isn’t set up yet (Firebase console → Firestore).',
  TOO_BIG: 'Your save is too big for one backup.',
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
  session: read(localStorage, SESSION_KEY), // { uid, email, idToken, refreshToken, expiresAt, lastBackup }
  pendingEmail: read(localStorage, EMAIL_KEY),
}
const listeners = new Set()
const set = (patch) => {
  state = { ...state, ...patch }
  if ('session' in patch) write(localStorage, SESSION_KEY, state.session)
  if ('pendingEmail' in patch) write(localStorage, EMAIL_KEY, state.pendingEmail)
  listeners.forEach((listener) => listener())
}
/** { session, pendingEmail } — re-renders when it changes. */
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

// a fresh ID token (they last an hour)
async function idToken() {
  const s = state.session
  if (!s) throw new CloudError('TOKEN_EXPIRED')
  if (s.expiresAt > Date.now()) return s.idToken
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

/** Register, step 1: Rotom emails you a link — opening it confirms your email. */
export async function sendVerifyLink(email) {
  const address = email.trim()
  await auth('sendOobCode', {
    requestType: 'EMAIL_SIGNIN',
    email: address,
    continueUrl: `${window.location.origin}/?cloud=verify`,
    canHandleCodeInApp: true,
  })
  set({ pendingEmail: address })
}
export const forgetPendingEmail = () => set({ pendingEmail: null })

/** The sign-in link you arrived with (its code), if this page was opened from one. */
function linkCode(href) {
  try {
    const url = new URL(href)
    const inner = url.searchParams.get('link') ?? url.searchParams.get('deep_link_id')
    const target = inner ? new URL(inner) : url
    return target.searchParams.get('mode') === 'signIn' ? target.searchParams.get('oobCode') : null
  } catch {
    return null
  }
}
/**
 * Opened from Rotom's email: keep the link for the Trainer page (where you finish registering) and
 * tidy the address bar. Call once, at start-up. Returns true if there was one.
 */
export function captureEmailLink() {
  if (typeof window === 'undefined' || !linkCode(window.location.href)) return false
  write(sessionStorage, LINK_KEY, window.location.href)
  window.history.replaceState(null, '', `${window.location.pathname}#/trainer`)
  return true
}
/** The sign-in link waiting to be finished (from captureEmailLink), or null. */
export const waitingLink = () => {
  const href = read(sessionStorage, LINK_KEY)
  return href && linkCode(href) ? href : null
}
export const dropLink = () => write(sessionStorage, LINK_KEY, null)

/**
 * Register, step 2: the link was opened — your email is confirmed and you're signed in.
 * Returns { needsPassword } (true: a new account — choose its password next).
 */
export async function finishVerify(email, href) {
  const data = await auth('signInWithEmailLink', { email: email.trim(), oobCode: linkCode(href) })
  dropLink()
  set({ pendingEmail: null })
  startSession(data)
  const look = await auth('lookup', { idToken: data.idToken }).catch(() => null)
  const user = look?.users?.[0]
  return { needsPassword: !user?.passwordUpdatedAt, isNewUser: Boolean(data.isNewUser) }
}

/** Register, step 3: choose your password — the account is created. */
export async function createPassword(password) {
  const data = await auth('update', { idToken: await idToken(), password, returnSecureToken: true })
  startSession(data)
}

// ---------- signing in ----------
export async function signIn(email, password) {
  const data = await auth('signInWithPassword', { email: email.trim(), password, returnSecureToken: true })
  startSession(data, { lastBackup: null })
}
export const resetPassword = (email) => auth('sendOobCode', { requestType: 'PASSWORD_RESET', email: email.trim() })
export const signOut = () => set({ session: null })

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
