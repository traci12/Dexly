import { useEffect, useState } from 'react'

import AppTabBar from '../../components/AppTabBar.jsx'
import Icon from '../../components/Icon.jsx'
import Adventure from './Adventure.jsx'
import RotomPick from '../../components/RotomPick.jsx'
import usePartner from '../../hooks/usePartner.js'
import useTypewriter from '../../hooks/useTypewriter.js'
import { buzzPhone } from '../../lib/buzz.js'
import { playCry } from '../../lib/cry.js'
import {
  canPetToday,
  checkMissedDays,
  choosePartner,
  clearChange,
  dayOf,
  daysBetween,
  expToNext,
  getPartner,
  hearts,
  LEVELS,
  moodLine,
  MOODS,
  moodOf,
  partnerName,
  petPartner,
  releasePartner,
  renamePartner,
  STARTERS,
  visitAction,
} from '../../lib/partner.js'
import { artworkUrl, loadDexList, SPRITES } from '../../lib/pokeapi.js'
import { sfxFlash, sfxStart, sfxZap } from '../../lib/sfx.js'
import { typeStyle } from '../../lib/types.js'
import '../Dex/Dex.css'
import './PartnerPC.css'

const gif = (id) => `${SPRITES}/other/showdown/${id}.gif`

// Kept while the app is open: which PC view you were on.
const memory = { view: 'box' }

/** The PC: choose a partner (first time), then visit it in your PC box. */
export default function PartnerPC() {
  const partner = usePartner()
  const [asking, setAsking] = useState(false)
  const [items, setItems] = useState(null)
  const [view, setView] = useState(memory.view)

  useEffect(() => {
    let alive = true
    loadDexList()
      .then((data) => alive && setItems(data.items))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  return (
    <div className="app pc-app">
      <header className="quiz-bar">
        <h1 className="quiz-bar__title">{partner ? 'PC' : 'Choose your partner'}</h1>
      </header>
      <main className="quiz-body pc-body">
        {partner ? (
          <>
            <div className="pc-tabs" role="tablist" aria-label="PC">
              {[
                ['box', 'PC Box'],
                ['adventure', 'Adventure'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={view === id}
                  className="tabs__tab"
                  onClick={() => {
                    setView(id)
                    memory.view = id
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            {view === 'adventure' ? <Adventure partner={partner} items={items} /> : <PCBox partner={partner} />}
          </>
        ) : (
          <StarterChoice />
        )}
      </main>
      <AppTabBar active="pc" onAskRotom={() => setAsking(true)} askOpen={asking} askDisabled={!items} />
      {asking && items && <RotomPick pool={items} onClose={() => setAsking(false)} />}
    </div>
  )
}

// ---------- Choose your partner ----------

function StarterChoice() {
  const [opened, setOpened] = useState(null) // starter id
  const [nickname, setNickname] = useState('')
  const [sending, setSending] = useState(false)
  const starter = STARTERS.find((s) => s.id === opened)
  const line = starter
    ? `${starter.name}! ${starter.about} Will you choose it? Zzt!`
    : 'Bzzt! Every Trainer needs a partner! Choose one of these three Pokémon. It will live in your PC box. Zzt!'
  const rotom = useTypewriter(line, { speed: 24 })

  const open = (s) => {
    if (sending) return
    setOpened(s.id)
    sfxZap(0.6)
    playCry(s.id)
  }

  const confirm = () => {
    if (!starter) return
    setSending(true)
    sfxStart()
    buzzPhone([40, 40, 80])
    // The Poké Ball flies into the PC, then the PC box appears.
    setTimeout(() => choosePartner(starter, nickname), 1100)
  }

  return (
    <>
      <RotomSays text={rotom.shown} onClick={rotom.skip} />

      <div className={`starters${sending ? ' is-sending' : ''}`} role="radiogroup" aria-label="Partner Pokémon">
        {STARTERS.map((s) => {
          const isOpen = opened === s.id
          return (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={isOpen}
              aria-label={s.name}
              className={`starter${isOpen ? ' is-open' : ''}${opened && !isOpen ? ' is-other' : ''}`}
              onClick={() => open(s)}
              data-sfx="off"
            >
              <span className="starter__stage">
                {isOpen ? (
                  <img className="starter__mon" src={artworkUrl(s.id)} alt="" crossOrigin="anonymous" />
                ) : (
                  <span className="pokeball" aria-hidden="true" />
                )}
              </span>
              <span className="starter__name">{isOpen ? s.name : '?'}</span>
              {isOpen && (
                <span className="starter__types">
                  {s.types.map((t) => (
                    <span key={t} className="dex-card__type" style={typeStyle(t)}>
                      {t}
                    </span>
                  ))}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {starter && !sending && (
        <div className="starter-confirm">
          <label className="starter-confirm__nick">
            Nickname <span>(optional)</span>
            <input
              type="text"
              value={nickname}
              maxLength={12}
              placeholder={starter.name}
              onChange={(event) => setNickname(event.target.value)}
              autoComplete="off"
            />
          </label>
          <button type="button" className="starter-confirm__go" onClick={confirm} data-sfx="off">
            I choose you, {nickname.trim() || starter.name}!
          </button>
        </div>
      )}
      {sending && (
        <p className="starter-sending" aria-live="polite">
          Sending {nickname.trim() || starter?.name} to your PC…
        </p>
      )}
    </>
  )
}

// ---------- The PC box ----------

function PCBox({ partner }) {
  const [now] = useState(() => new Date())
  const [event, setEvent] = useState(null) // { emoji, anim, text, key }
  const [heartsBurst, setHeartsBurst] = useState(0)
  const [renaming, setRenaming] = useState(false)
  const [releasing, setReleasing] = useState(false)

  // On arrival: count missed days, then maybe your partner does something.
  useEffect(() => {
    const { partner: p, lost } = checkMissedDays()
    if (lost) {
      buzzPhone([80])
      return undefined
    }
    const action = visitAction(p, moodOf(p))
    if (!action) return undefined
    const timer = setTimeout(() => {
      setEvent({ ...action, key: Date.now() })
      playCry(p.id)
    }, 1400)
    return () => clearTimeout(timer)
  }, [])

  const mood = moodOf(partner)
  const name = partnerName(partner)
  const h = hearts(partner.affection)
  const canPet = canPetToday(partner)
  const line = event?.text ?? moodLine(partner, mood)
  const rotom = useTypewriter(line, { speed: 26 })

  const pet = () => {
    const gained = petPartner()
    playCry(partner.id)
    if (gained) {
      clearChange()
      sfxStart()
      setHeartsBurst((n) => n + 1)
      const streak = getPartner()?.streak ?? 1
      setEvent({
        emoji: h >= 3 ? '😍' : '😊',
        anim: 'hop',
        key: Date.now(),
        text: `${name} loves the attention! Affection +${gained}${streak >= 3 ? ` (${streak}-day streak bonus!)` : ''}. Bzzt!`,
      })
    } else {
      setEvent({
        emoji: mood === 'sleepy' ? '💤' : '☺️',
        anim: 'peek',
        key: Date.now(),
        text: `${name} is happy to see you again! You already spent time together today. Come back tomorrow! Zzt!`,
      })
    }
  }

  const emoji = event?.emoji ?? MOODS[mood].emoji
  const together = daysBetween(partner.chosenOn, dayOf(now)) + 1

  return (
    <>
      <RotomSays text={rotom.shown} onClick={rotom.skip} />

      <section className={`pc-box is-${mood}`} aria-label="PC box">
        <div className="pc-box__bar">
          <span>Box 1 · Lv. {partner.level}</span>
          <span>{MOODS[mood].label}</span>
        </div>
        <div className="pc-box__room">
          <button
            type="button"
            className={`partner${event ? ` is-${event.anim}` : ''}`}
            key={event?.key ?? 'idle'}
            onClick={pet}
            aria-label={canPet ? `Spend time with ${name}` : `Say hi to ${name}`}
            data-sfx="off"
          >
            <span className="partner__emote" aria-hidden="true">
              {emoji}
            </span>
            <img
              className="partner__sprite"
              src={gif(partner.id)}
              alt={name}
              crossOrigin="anonymous"
              draggable="false"
            />
            <span className="partner__shadow" aria-hidden="true" />
          </button>
          {heartsBurst > 0 && (
            <span className="partner__hearts" key={heartsBurst} aria-hidden="true">
              {['❤️', '💖', '❤️', '💕', '❤️'].map((heart, i) => (
                <span key={i} style={{ '--i': i }}>
                  {heart}
                </span>
              ))}
            </span>
          )}
          {canPet && <span className="pc-box__hint">Tap {name}!</span>}
        </div>
      </section>

      <section className="partner-card">
        <div className="partner-card__head">
          <div>
            <span className="partner-card__name">
              {name} <span className="partner-card__lv">Lv. {partner.level}</span>
            </span>
            <span className="partner-card__species">
              {partner.nickname ? `${partner.species} · ` : ''}EXP {partner.exp}/{expToNext(partner.level)}
            </span>
          </div>
          <button type="button" className="rotom-pick__again partner-card__rename" onClick={() => setRenaming((v) => !v)}>
            Rename
          </button>
        </div>
        {renaming && (
          <form
            className="partner-rename"
            onSubmit={(e) => {
              e.preventDefault()
              renamePartner(new FormData(e.currentTarget).get('nick'))
              setRenaming(false)
            }}
          >
            <input name="nick" defaultValue={partner.nickname ?? ''} maxLength={12} placeholder={partner.species} autoFocus />
            <button type="submit">Save</button>
          </form>
        )}
        <div className="partner-card__affection">
          <span className="partner-hearts" aria-label={`${h} of 5 hearts`}>
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i} className={i < h ? 'is-full' : ''}>
                {i < h ? '❤️' : '🤍'}
              </span>
            ))}
          </span>
          <span className="partner-card__level">{LEVELS[h]}</span>
        </div>
        <span className="partner-bar" aria-hidden="true">
          <span style={{ width: `${partner.affection}%` }} />
        </span>
        <dl className="partner-facts">
          <div>
            <dt>Today</dt>
            <dd>{canPet ? 'Not visited' : 'Visited ✓'}</dd>
          </div>
          <div>
            <dt>Streak</dt>
            <dd>🔥 {partner.streak} day{partner.streak === 1 ? '' : 's'}</dd>
          </div>
          <div>
            <dt>Together</dt>
            <dd>
              {together} day{together === 1 ? '' : 's'}
            </dd>
          </div>
        </dl>
        <p className="partner-card__tip">
          Visit once a day and tap {name} to grow your bond. Miss 3 days in a row and it will feel let down.
        </p>
        {!releasing ? (
          <button type="button" className="partner-release" onClick={() => setReleasing(true)}>
            <Icon name="exit" size={16} />
            Release {name}
          </button>
        ) : (
          <div className="partner-release-confirm">
            <span>Release {name} and choose a new partner? Its affection will be lost.</span>
            <button
              type="button"
              onClick={() => {
                sfxFlash()
                releasePartner()
              }}
            >
              <Icon name="exit" size={15} />
              Release
            </button>
            <button type="button" onClick={() => setReleasing(false)}>
              Keep
            </button>
          </div>
        )}
      </section>
    </>
  )
}

function RotomSays({ text, onClick }) {
  return (
    <div className="rotom-tip">
      <img src={`${SPRITES}/other/showdown/479.gif`} alt="" crossOrigin="anonymous" draggable="false" />
      <p className="rotom-tip__bubble" aria-live="polite" onClick={onClick}>
        <span className="rotom-tip__name">Rotom</span>
        {text}
      </p>
    </div>
  )
}
