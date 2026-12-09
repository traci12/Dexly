import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

import AppTabBar from '../../components/AppTabBar.jsx'
import RotomNews from '../../components/RotomNews.jsx'
import { useCloud } from '../../lib/cloud.js'
import { addFriend, findByCode, removeFriend, showCode, syncFriends, useFriends } from '../../lib/friends.js'
import { SPRITES } from '../../lib/pokeapi.js'
import { sfxZap } from '../../lib/sfx.js'
import { trainerArt } from '../../lib/trainerProfile.js'
import '../Dex/Dex.css'
import '../PC/PartnerPC.css'
import './TrainerScreen.css'
import './CloudSave.css'
import './FriendsScreen.css'

const sprite = (id, shiny) => `${SPRITES}/${shiny ? 'shiny/' : ''}${id}.png`
const when = (iso) => (iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—')

/** A Trainer's card: their picture, name, Friend Code, partner and record. */
function TrainerCard({ t, children }) {
  return (
    <div className="friend-card">
      <img className="friend-card__me" src={trainerArt(t.gender)} alt="" draggable="false" />
      <div className="friend-card__info">
        <b className="friend-card__name">
          {t.name || 'Trainer'} <span>{t.gender === 'female' ? '♀' : t.gender === 'male' ? '♂' : ''}</span>
        </b>
        <small className="friend-card__code">Friend Code {showCode(t.code)}</small>
        {t.partner && (
          <span className="friend-card__partner">
            {t.partnerId > 0 && <img src={sprite(t.partnerId, t.partnerShiny)} alt="" width="40" height="40" />}
            <span>
              {t.partner} <small>Lv. {t.partnerLevel}</small>
            </span>
          </span>
        )}
        <span className="friend-card__stats">
          <span title="Gym Badges">🏅 {t.badges ?? 0}</span>
          <span title="Pokédex caught">📕 {t.dex ?? 0}</span>
          <span title="Championships">👑 {t.champion ?? 0}</span>
          <span title="Last seen">🕒 {when(t.updated)}</span>
        </span>
        {children}
      </div>
    </div>
  )
}

/** Friends (from the Trainer page): your Friend Code, add a friend by theirs, your friend list. */
export default function FriendsScreen() {
  const { session } = useCloud()
  const signedIn = Boolean(session?.verified)
  const { friends, code } = useFriends()
  const [typed, setTyped] = useState('')
  const [found, setFound] = useState(null) // the Trainer whose code you typed
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState(null)
  const [removing, setRemoving] = useState(null) // uid you're about to remove
  const [news, setNews] = useState(null)

  const rotom = (n) => {
    sfxZap(0.7)
    setNews({ tag: 'Friends', icon: <span className="cloud-news__icon">👥</span>, ...n })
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

  // signed in: your Friend Code, your profile up to date, your friends' latest
  useEffect(() => {
    if (!signedIn) return undefined
    const timer = setTimeout(() => run('Updating your friends…', syncFriends), 0)
    return () => clearTimeout(timer)
  }, [signedIn]) // eslint-disable-line react-hooks/exhaustive-deps

  const find = (event) => {
    event.preventDefault()
    setFound(null)
    run('Looking for that Trainer…', async () => {
      const t = await findByCode(typed)
      if (!t) setError('No Trainer has that Friend Code. Check the digits and try again.')
      else setFound(t)
    })
  }
  const add = () =>
    run('Adding…', async () => {
      await addFriend(found)
      rotom({
        title: `${found.name || 'Trainer'} is your friend!`,
        sub: `Friend Code ${showCode(found.code)}`,
        text: `Bzzt! ${found.name || 'That Trainer'} is on your friend list now! Rotom will keep their Trainer card up to date — their partner, Badges and Pokédex. Zzt!`,
      })
      setFound(null)
      setTyped('')
    })
  const remove = (t) =>
    run('Removing…', async () => {
      await removeFriend(t.uid)
      setRemoving(null)
    })

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(showCode(code))
      rotom({ title: 'Copied!', sub: showCode(code), text: 'Bzzt! Your Friend Code is copied — send it to a friend so they can add you! Zzt!' })
    } catch {
      setError('Couldn’t copy — write it down instead!')
    }
  }
  const share = () =>
    navigator.share?.({ title: 'My Dexly Friend Code', text: `Add me on Dexly! My Friend Code: ${showCode(code)} — https://dexly-web.web.app` }).catch(() => {})

  return (
    <div className="app pc-app">
      <header className="quiz-bar">
        <h1 className="quiz-bar__title">Friends</h1>
      </header>
      <main className="quiz-body pc-body trainer-body friends-body">
        <a className="friends-back" href="#/trainer">
          ← Trainer
        </a>
        {!signedIn ? (
          <section className="friends-card friends-signin">
            <b>Sign in to add friends</b>
            <p>Friends are other Trainers with a Dexly account. Register or sign in on the Trainer page (Cloud save), then come back here for your Friend Code.</p>
            <a className="cloud__go" href="#/trainer">
              Go to Cloud save
            </a>
          </section>
        ) : (
          <>
            <section className="friends-card friends-code" aria-label="Your Friend Code">
              <span className="friends-code__label">Your Friend Code</span>
              <b className="friends-code__value">{code ? showCode(code) : '…'}</b>
              <div className="cloud__actions">
                <button type="button" className="cloud__go" onClick={copy} disabled={!code}>
                  Copy
                </button>
                {typeof navigator !== 'undefined' && navigator.share && (
                  <button type="button" className="cloud__ghost" onClick={share} disabled={!code}>
                    Share
                  </button>
                )}
              </div>
            </section>

            <section className="friends-card" aria-label="Add a friend">
              <h2 className="trainer-stats__title">Add a friend</h2>
              <form className="cloud__form" onSubmit={find}>
                <input
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="Their Friend Code: 1234-5678-9012"
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  required
                />
                <button type="submit" className="cloud__go" disabled={Boolean(busy)}>
                  Find Trainer
                </button>
              </form>
              {found && (
                <TrainerCard t={found}>
                  <div className="cloud__actions">
                    <button type="button" className="cloud__go" onClick={add} disabled={Boolean(busy)}>
                      Add friend
                    </button>
                    <button type="button" className="cloud__ghost" onClick={() => setFound(null)}>
                      Cancel
                    </button>
                  </div>
                </TrainerCard>
              )}
            </section>
          </>
        )}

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

        <section aria-label="Your friends">
          <h2 className="trainer-stats__title">
            Your friends <span className="team-count">{friends.length}</span>
          </h2>
          {friends.length === 0 ? (
            <p className="friends-empty">No friends yet — share your Friend Code, or add a friend by theirs!</p>
          ) : (
            <ul className="friends-list">
              {friends.map((t) => (
                <li key={t.uid}>
                  <TrainerCard t={t}>
                    {removing === t.uid ? (
                      <div className="friends-confirm">
                        <span>Remove {t.name || 'this Trainer'}?</span>
                        <button type="button" className="cloud__go is-danger" onClick={() => remove(t)} disabled={Boolean(busy) || !signedIn}>
                          Remove
                        </button>
                        <button type="button" className="cloud__ghost" onClick={() => setRemoving(null)}>
                          Keep
                        </button>
                      </div>
                    ) : (
                      <button type="button" className="cloud__link friends-remove" onClick={() => setRemoving(t.uid)} disabled={!signedIn}>
                        Remove friend
                      </button>
                    )}
                  </TrainerCard>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
      <AppTabBar active="trainer" />
      {news &&
        createPortal(
          <RotomNews key={news.title} news={news} onGo={() => setNews(null)} onClose={() => setNews(null)} />,
          document.body,
        )}
    </div>
  )
}
