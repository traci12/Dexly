import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import RotomNews from '../../components/RotomNews.jsx'
import {
  applyNewPassword,
  applyVerifyCode,
  backup,
  cameFromVerify,
  checkVerified,
  fetchBackup,
  register,
  resendVerify,
  resetPassword,
  restore,
  signIn,
  signOut,
  takeEmailAction,
  useCloud,
} from '../../lib/cloud.js'
import { sfxZap } from '../../lib/sfx.js'
import './CloudSave.css'

const when = (iso) =>
  iso
    ? new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
    : 'never'

/**
 * Cloud save, on the Trainer page: register (your email and a password — then verify your email
 * from Rotom's link before the account is ready), sign in, back up and restore — Rotom talks you
 * through it in its pop-up.
 */
export default function CloudSave({ trainer }) {
  const { session } = useCloud()
  const [tab, setTab] = useState('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [busy, setBusy] = useState(null) // what's happening ('Sending…'), or null
  const [error, setError] = useState(null)
  const [news, setNews] = useState(null) // Rotom's pop-up: { ...RotomNews news, onGo }
  const started = useRef(false)
  const [resetCode, setResetCode] = useState(null) // (opened a password reset link: choose a new one here)

  const rotom = (n) => {
    sfxZap(0.7)
    setNews({ tag: 'Cloud save', icon: <span className="cloud-news__icon">☁️</span>, ...n })
  }
  const run = async (label, job) => {
    setBusy(label)
    setError(null)
    try {
      return await job()
    } catch (e) {
      setError(e.message)
      return undefined
    } finally {
      setBusy(null)
    }
  }

  // Back up now — then Rotom says so
  const doBackup = () =>
    run('Backing up…', async () => {
      const done = await backup()
      rotom({
        title: 'Backed up!',
        sub: `${done.pokemon} Pokémon · ${when(done.savedAt)}`,
        text: `Bzzt! Rotom sent your whole adventure to the cloud — your partner, your Box (${done.pokemon} Pokémon), your bag, badges and Pokédex. If anything happens to this phone, sign in and restore it! Zzt!`,
      })
    })
  // Rotom asks: back up what's on this phone to your account?
  const offerBackup = (title, intro, address) =>
    rotom({
      title,
      sub: address,
      text: `${intro} Want Rotom to back up your adventure to your account now — your partner, your Box, bag, badges and Pokédex? Then nothing's lost, even if this phone is. Zzt!`,
      go: 'Back up now',
      ok: 'Later',
      onGo: doBackup,
    })
  // Rotom asks: put your cloud save on this phone?
  const offerRestore = (save) =>
    rotom({
      title: 'Your cloud save',
      sub: `${save.trainer || 'Trainer'} · ${save.pokemon} Pokémon · ${when(save.savedAt)}`,
      text: `Bzzt! Rotom found your backup from ${when(save.savedAt)}${save.trainer ? ` — ${save.trainer}'s adventure` : ''}, with ${save.pokemon} Pokémon. Restore it to this phone? What's on this phone now will be replaced. Zzt!`,
      go: 'Restore it',
      ok: 'Not now',
      onGo: () => restore(save),
    })
  // signed in and verified: if your account has a backup, offer it — otherwise, offer to make one
  const afterSignIn = (intro, address) =>
    run('Checking your cloud save…', async () => {
      const save = await fetchBackup()
      if (save) offerRestore(save)
      else offerBackup('Signed in!', intro, address)
    })

  // Is the email verified now? (your account is ready: Rotom asks to back up)
  const verifyNow = (quiet = false) =>
    run('Checking your email…', async () => {
      const ok = await checkVerified()
      if (ok)
        offerBackup(`Welcome, ${trainer || 'Trainer'}!`, `Bzzt! Your email is verified — your Dexly account is ready!`, session?.email)
      else if (!quiet) setError('Not verified yet — open the link in Rotom’s email first (check your spam folder too).')
    })

  // opened from one of Rotom's emails: finish it here — verify the email (Dexly applies the link's
  // code itself), or choose a new password; or, back from Firebase's own page, check it
  const finishVerify = (oobCode) =>
    run('Verifying your email…', async () => {
      const address = await applyVerifyCode(oobCode)
      if (session) offerBackup(`Welcome, ${trainer || 'Trainer'}!`, 'Bzzt! Your email is verified — your Dexly account is ready!', address)
      else {
        setTab('signin')
        setEmail(address)
        rotom({
          title: 'Email verified!',
          sub: address,
          text: `Bzzt! ${address} is verified — your Dexly account is ready! Sign in here to back up your adventure. Zzt!`,
        })
      }
    })
  useEffect(() => {
    if (started.current) return undefined
    started.current = true
    const action = takeEmailAction()
    const back = cameFromVerify()
    const timer = setTimeout(() => {
      if (action?.mode === 'verifyEmail') finishVerify(action.oobCode)
      else if (action?.mode === 'resetPassword') setResetCode(action.oobCode)
      else if (back && session && !session.verified) verifyNow()
    }, 0)
    return () => clearTimeout(timer)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const doReset = (event) => {
    event.preventDefault()
    if (password.length < 6) return setError('Pick a password with at least 6 characters.')
    if (password !== again) return setError('The two passwords don’t match.')
    run('Changing your password…', async () => {
      const address = await applyNewPassword(resetCode, password)
      setResetCode(null)
      setPassword('')
      setAgain('')
      setTab('signin')
      if (address) setEmail(address)
      rotom({ title: 'Password changed!', sub: address, text: 'Bzzt! Your new password is set — sign in with it here. Zzt!' })
    })
  }

  const doRegister = (event) => {
    event.preventDefault()
    if (password.length < 6) return setError('Pick a password with at least 6 characters.')
    if (password !== again) return setError('The two passwords don’t match.')
    run('Creating your account…', async () => {
      await register(email, password)
      setPassword('')
      setAgain('')
      rotom({
        title: 'Check your inbox!',
        sub: email.trim(),
        text: `Bzzt! Rotom sent a verification link to ${email.trim()}. Open it to verify your email — then your account is ready and Rotom can back up your adventure. (No email? Check your spam folder.) Zzt!`,
      })
    })
  }

  const doSignIn = (event) => {
    event.preventDefault()
    run('Signing in…', async () => {
      const { verified } = await signIn(email, password)
      setPassword('')
      if (verified) afterSignIn('Bzzt! You’re signed in!', email.trim())
      else
        rotom({
          title: 'Verify your email',
          sub: email.trim(),
          text: `Bzzt! You're signed in, but your email isn't verified yet. Open the link Rotom sent to ${email.trim()} — or tap "Send the link again". Zzt!`,
        })
    })
  }

  const forgot = () => {
    if (!email.trim()) return setError('Type your email first, then tap “Forgot password?”.')
    run('Sending…', async () => {
      await resetPassword(email)
      rotom({
        title: 'Reset link sent',
        sub: email.trim(),
        text: `Bzzt! Rotom sent a password reset link to ${email.trim()}. Pick a new password there, then sign in here. Zzt!`,
      })
    })
  }

  const doRestore = () =>
    run('Checking your cloud save…', async () => {
      const save = await fetchBackup()
      if (save) offerRestore(save)
      else
        rotom({
          title: 'No backup yet',
          text: 'Bzzt! Your account has no backup yet — tap “Back up now” to make one. Zzt!',
        })
    })

  const out = () => {
    signOut()
    setTab('signin')
    setError(null)
  }

  let body
  if (resetCode) {
    body = (
      <form className="cloud__form" onSubmit={doReset}>
        <p className="cloud__step">
          <b>Choose a new password</b> · for your Dexly account.
        </p>
        <input type="password" autoComplete="new-password" placeholder="New password (6+ characters)" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <input type="password" autoComplete="new-password" placeholder="New password again" value={again} onChange={(e) => setAgain(e.target.value)} required />
        <button type="submit" className="cloud__go" disabled={Boolean(busy)}>
          Set new password
        </button>
        <button type="button" className="cloud__link" onClick={() => setResetCode(null)} disabled={Boolean(busy)}>
          Cancel
        </button>
      </form>
    )
  } else if (session && !session.verified) {
    // registered (or signed in) — the account is ready once the email is verified
    body = (
      <div className="cloud__form">
        <p className="cloud__step">
          <b>Verify your email</b> · Rotom sent a link to <b>{session.email}</b>. Open it, then come back here — your
          account is ready once it’s verified.
        </p>
        <div className="cloud__actions is-stack">
          <button type="button" className="cloud__go" onClick={() => verifyNow()} disabled={Boolean(busy)}>
            I’ve verified it
          </button>
          <button
            type="button"
            className="cloud__ghost"
            disabled={Boolean(busy)}
            onClick={() =>
              run('Sending…', async () => {
                await resendVerify()
                rotom({ title: 'Sent again!', sub: session.email, text: `Bzzt! A fresh link is on its way to ${session.email}. Zzt!` })
              })
            }
          >
            Send the link again
          </button>
        </div>
        <button type="button" className="cloud__link" onClick={out} disabled={Boolean(busy)}>
          Use another email
        </button>
      </div>
    )
  } else if (session) {
    body = (
      <>
        <p className="cloud__who">
          <span aria-hidden="true">☁️</span>
          <span>
            Signed in as <b>{session.email}</b>
            <small>Last backup: {when(session.lastBackup)}</small>
          </span>
        </p>
        <div className="cloud__actions">
          <button type="button" className="cloud__go" onClick={doBackup} disabled={Boolean(busy)}>
            Back up now
          </button>
          <button type="button" className="cloud__ghost" onClick={doRestore} disabled={Boolean(busy)}>
            Restore
          </button>
        </div>
        <button type="button" className="cloud__link" onClick={out} disabled={Boolean(busy)}>
          Sign out
        </button>
      </>
    )
  } else {
    body = (
      <>
        <div className="cloud__tabs" role="tablist">
          {[
            ['signin', 'Sign in'],
            ['register', 'Register'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={tab === id ? 'is-on' : ''}
              onClick={() => {
                setTab(id)
                setError(null)
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {tab === 'register' ? (
          <form className="cloud__form" onSubmit={doRegister}>
            <p className="cloud__step">
              Choose your email and a password. Rotom emails you a link — <b>verify your email</b> and your account is ready.
            </p>
            <input type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input type="password" autoComplete="new-password" placeholder="Password (6+ characters)" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <input type="password" autoComplete="new-password" placeholder="Password again" value={again} onChange={(e) => setAgain(e.target.value)} required />
            <button type="submit" className="cloud__go" disabled={Boolean(busy)}>
              Register &amp; verify email
            </button>
          </form>
        ) : (
          <form className="cloud__form" onSubmit={doSignIn}>
            <input type="email" autoComplete="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            <input type="password" autoComplete="current-password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button type="submit" className="cloud__go" disabled={Boolean(busy)}>
              Sign in
            </button>
            <button type="button" className="cloud__link" onClick={forgot} disabled={Boolean(busy)}>
              Forgot password?
            </button>
          </form>
        )}
      </>
    )
  }

  return (
    <section className="cloud" aria-label="Cloud save">
      <h2 className="trainer-stats__title">Cloud save</h2>
      <div className="cloud__card">
        {!session && (
          <p className="cloud__intro">Keep your adventure safe: back it up to a Dexly account and restore it on any phone.</p>
        )}
        {body}
        {busy && (
          <p className="cloud__busy" role="status">
            <span className="cloud__spinner" aria-hidden="true" /> {busy}
          </p>
        )}
        {error && (
          <p className="cloud__error" role="alert">
            {error}
          </p>
        )}
      </div>
      {news &&
        createPortal(
          <RotomNews
            key={news.title}
            news={news}
            onGo={() => {
              const go = news.onGo
              setNews(null)
              go?.()
            }}
            onClose={() => setNews(null)}
          />,
          document.body,
        )}
    </section>
  )
}
