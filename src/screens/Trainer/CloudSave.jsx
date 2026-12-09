import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import RotomNews from '../../components/RotomNews.jsx'
import {
  backup,
  createPassword,
  fetchBackup,
  finishVerify,
  forgetPendingEmail,
  resetPassword,
  restore,
  sendVerifyLink,
  signIn,
  signOut,
  useCloud,
  waitingLink,
} from '../../lib/cloud.js'
import { sfxZap } from '../../lib/sfx.js'
import './CloudSave.css'

const when = (iso) =>
  iso
    ? new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
    : 'never'

/**
 * Cloud save, on the Trainer page: register (verify your email first, then choose a password),
 * sign in, back up and restore — Rotom talks you through it in its pop-up.
 */
export default function CloudSave({ trainer }) {
  const { session, pendingEmail } = useCloud()
  const [tab, setTab] = useState(pendingEmail ? 'register' : 'signin')
  const [email, setEmail] = useState(pendingEmail ?? '')
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [busy, setBusy] = useState(null) // what's happening ('Sending…'), or null
  const [error, setError] = useState(null)
  const [link] = useState(() => waitingLink()) // (arrived from Rotom's email: finish registering)
  const [step, setStep] = useState(link ? 'verify' : null) // 'verify' | 'password' | null
  const [news, setNews] = useState(null) // Rotom's pop-up: { ...RotomNews news, onGo, onOk }
  const started = useRef(false)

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
  const offerBackup = (title, intro) =>
    rotom({
      title,
      sub: session?.email ?? email,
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
  // signed in: if your account has a backup, offer it — otherwise, offer to make one
  const afterSignIn = (intro) =>
    run('Checking your cloud save…', async () => {
      const save = await fetchBackup()
      if (save) offerRestore(save)
      else offerBackup('Signed in!', intro)
    })

  const verify = (address) =>
    run('Verifying your email…', async () => {
      const { needsPassword } = await finishVerify(address, link)
      if (needsPassword) {
        setStep('password')
        rotom({
          title: 'Email verified!',
          sub: address,
          text: `Bzzt! Your email ${address} is confirmed! One more step: choose a password to create your Dexly account. Zzt!`,
          ok: 'Choose a password',
        })
      } else {
        setStep(null)
        afterSignIn('Bzzt! Welcome back — you’re signed in!')
      }
    }).then((r) => {
      if (r === undefined) setStep((s) => (s === 'verify' ? 'verify-failed' : s))
    })

  // opened from Rotom's email on this phone: finish verifying right away
  useEffect(() => {
    if (step !== 'verify' || !link || !pendingEmail || started.current) return
    started.current = true
    verify(pendingEmail)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const sendLink = (event) => {
    event.preventDefault()
    run('Sending…', async () => {
      await sendVerifyLink(email)
      rotom({
        title: 'Check your inbox!',
        sub: email.trim(),
        text: `Bzzt! Rotom sent a link to ${email.trim()}. Open it on this phone to verify your email — then you'll choose a password and your account is ready. (No email? Check your spam folder.) Zzt!`,
      })
    })
  }

  const makeAccount = (event) => {
    event.preventDefault()
    if (password.length < 6) return setError('Pick a password with at least 6 characters.')
    if (password !== again) return setError('The two passwords don’t match.')
    run('Creating your account…', async () => {
      await createPassword(password)
      setPassword('')
      setAgain('')
      setStep(null)
      offerBackup(`Welcome, ${trainer || 'Trainer'}!`, 'Bzzt! Your Dexly account is ready!')
    })
  }

  const doSignIn = (event) => {
    event.preventDefault()
    run('Signing in…', async () => {
      await signIn(email, password)
      setPassword('')
      afterSignIn('Bzzt! You’re signed in!')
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

  let body
  if (session && step !== 'password') {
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
        <button
          type="button"
          className="cloud__link"
          onClick={() => {
            signOut()
            setTab('signin')
          }}
          disabled={Boolean(busy)}
        >
          Sign out
        </button>
      </>
    )
  } else if (step === 'password') {
    body = (
      <form className="cloud__form" onSubmit={makeAccount}>
        <p className="cloud__step">
          <b>Step 2 of 2</b> · Your email <b>{session?.email}</b> is verified ✓ Choose a password to create your account.
        </p>
        <input type="password" autoComplete="new-password" placeholder="Password (6+ characters)" value={password} onChange={(e) => setPassword(e.target.value)} />
        <input type="password" autoComplete="new-password" placeholder="Password again" value={again} onChange={(e) => setAgain(e.target.value)} />
        <button type="submit" className="cloud__go" disabled={Boolean(busy)}>
          Create account
        </button>
      </form>
    )
  } else if ((step === 'verify' || step === 'verify-failed') && link) {
    // opened the link on another device (or verifying failed): which email was it?
    body = (
      <form
        className="cloud__form"
        onSubmit={(event) => {
          event.preventDefault()
          verify(email)
        }}
      >
        <p className="cloud__step">
          <b>Finish verifying</b> · Type the email you registered with.
        </p>
        <input type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <button type="submit" className="cloud__go" disabled={Boolean(busy)}>
          Verify my email
        </button>
      </form>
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
          pendingEmail ? (
            <div className="cloud__form">
              <p className="cloud__step">
                <b>Step 1 of 2</b> · Rotom sent a link to <b>{pendingEmail}</b>. Open it on this phone to verify your email.
              </p>
              <div className="cloud__actions">
                <button
                  type="button"
                  className="cloud__go"
                  disabled={Boolean(busy)}
                  onClick={() =>
                    run('Sending…', async () => {
                      await sendVerifyLink(pendingEmail)
                      rotom({ title: 'Sent again!', sub: pendingEmail, text: `Bzzt! A fresh link is on its way to ${pendingEmail}. Zzt!` })
                    })
                  }
                >
                  Resend link
                </button>
                <button type="button" className="cloud__ghost" onClick={forgetPendingEmail} disabled={Boolean(busy)}>
                  Other email
                </button>
              </div>
            </div>
          ) : (
            <form className="cloud__form" onSubmit={sendLink}>
              <p className="cloud__step">
                <b>Step 1 of 2</b> · Verify your email first: Rotom emails you a link. Open it, then choose a password.
              </p>
              <input type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <button type="submit" className="cloud__go" disabled={Boolean(busy)}>
                Send verification link
              </button>
            </form>
          )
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
        {!session && step !== 'password' && (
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
