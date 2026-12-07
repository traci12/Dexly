import { useEffect, useState } from 'react'

import AppTabBar from '../../components/AppTabBar.jsx'
import Icon from '../../components/Icon.jsx'
import Adventure from './Adventure.jsx'
import EvolveItems, { EvolveSceneHost } from './EvolveItems.jsx'
import BoxPortrait from './BoxPortrait.jsx'
import HeldItem from './HeldItem.jsx'
import PartnerAbility from './PartnerAbility.jsx'
import ShinySparkles from '../../components/ShinySparkles.jsx'
import PartnerStats from './PartnerStats.jsx'
import PokeMart from './PokeMart.jsx'
import RotomPick from '../../components/RotomPick.jsx'
import CategoryIcon from '../../components/CategoryIcon.jsx'
import useBag from '../../hooks/useBag.js'
import useBox from '../../hooks/useBox.js'
import usePartner from '../../hooks/usePartner.js'
import usePartnerMoves from '../../hooks/usePartnerMoves.js'
import useTypewriter from '../../hooks/useTypewriter.js'
import { formatMoney, ITEMS, itemSprite, ALL_ITEMS, maybePartnerFind } from '../../lib/bag.js'
import { heldIds } from '../../lib/held.js'
import { buzzPhone } from '../../lib/buzz.js'
import { playPokemonCry } from '../../lib/cry.js'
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
  interactPartner,
  isResting,
  restLeft,
  releasePartner,
  renamePartner,
  STARTERS,
  switchPartner,
  visitAction,
} from '../../lib/partner.js'
import { artworkUrl, loadDexList, SPRITES } from '../../lib/pokeapi.js'
import { sfxFlash, sfxGrumble, sfxStart, sfxTab, sfxZap } from '../../lib/sfx.js'
import { typeStyle } from '../../lib/types.js'
import '../Dex/Dex.css'
import './PartnerPC.css'

const gif = (id, shiny = false) => `${SPRITES}/other/showdown/${shiny ? 'shiny/' : ''}${id}.gif`
const still = (id, shiny = false) => `${SPRITES}/${shiny ? 'shiny/' : ''}${id}.png`

// The PC's three views
const PC_TABS = [
  ['box', 'PC Box'],
  ['adventure', 'Adventure'],
  ['mart', 'Poké Mart'],
]

// Each view's icon: a PC with a Poké Ball on screen, Rotom's radar, the Poké Mart's shopfront
function PCTabIcon({ name }) {
  const ink = '#3b0a10'
  if (name === 'box')
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <rect x="3" y="4" width="26" height="18" rx="3" fill="#dff3ff" stroke={ink} strokeWidth="2.2" />
        <path d="M11 13a5 5 0 0 1 10 0z" fill="#e3350d" stroke={ink} strokeWidth="1.6" />
        <path d="M11 13a5 5 0 0 0 10 0z" fill="#fff" stroke={ink} strokeWidth="1.6" />
        <circle cx="16" cy="13" r="1.8" fill="#fff" stroke={ink} strokeWidth="1.4" />
        <path d="M12 26h8M16 22v4" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    )
  if (name === 'adventure')
    return (
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="16" cy="16" r="12" fill="#c9f2c0" stroke={ink} strokeWidth="2.2" />
        <circle cx="16" cy="16" r="7" fill="none" stroke="#3fa34d" strokeWidth="1.4" />
        <path className="pc-tab__sweep" d="M16 16 L16 4 A12 12 0 0 1 26.4 10z" fill="#3fa34d" opacity="0.55" />
        <circle cx="21" cy="11" r="1.8" fill="#e3350d" />
        <circle cx="16" cy="16" r="1.8" fill={ink} />
      </svg>
    )
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <rect x="5" y="13" width="22" height="14" rx="1.5" fill="#fff" stroke={ink} strokeWidth="2.2" />
      <path d="M3 13l3-7h20l3 7z" fill="#2f80ed" stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M3 13c0 2 3 2 3 0 0 2 3.7 2 3.7 0 0 2 3.6 2 3.6 0 0 2 3.7 2 3.7 0 0 2 3.6 2 3.6 0 0 2 3.7 2 3.7 0 0 2 3.7 2 3.7 0" fill="#fff" stroke={ink} strokeWidth="1.6" />
      <rect x="13" y="19" width="6" height="8" fill="#ffd23f" stroke={ink} strokeWidth="1.6" />
      <circle cx="16" cy="9.5" r="1.6" fill="#fff" />
    </svg>
  )
}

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
            <div className="pc-tabs" role="tablist" aria-label="PC" style={{ '--active': PC_TABS.findIndex(([id]) => id === view) }}>
              <span className="pc-tabs__slider" aria-hidden="true" />
              {PC_TABS.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={view === id}
                  className="pc-tab"
                  data-sfx="off"
                  onClick={() => {
                    if (view !== id) sfxTab()
                    setView(id)
                    memory.view = id
                  }}
                >
                  <PCTabIcon name={id} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
            {view === 'adventure' ? (
              <Adventure partner={partner} items={items} />
            ) : view === 'mart' ? (
              <PokeMart />
            ) : (
              <PCBox key={partner.id} partner={partner} />
            )}
            <EvolveSceneHost />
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
    playPokemonCry(s)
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
  const box = useBox()
  const [now] = useState(() => new Date())
  const [event, setEvent] = useState(null) // { emoji, anim, text, key }
  const [stillPic, setStillPic] = useState(false) // no animated sprite: its still picture (it gets an idle motion)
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
      playPokemonCry(p)
    }, 1400)
    return () => clearTimeout(timer)
  }, [])

  // Visiting the PC: sometimes your partner has found something for you.
  useEffect(() => {
    const timer = setTimeout(() => {
      const p = getPartner()
      if (p && !isResting(p) && maybePartnerFind(partnerName(p), 0.5)) playPokemonCry(p)
    }, 3200)
    return () => clearTimeout(timer)
  }, [])

  // tick every second while resting, for the countdown
  const [, setTick] = useState(0)
  useEffect(() => {
    if (!partner.restUntil) return undefined
    const timer = setInterval(() => setTick((n) => n + 1), 1000)
    return () => clearInterval(timer)
  }, [partner.restUntil])

  const mood = moodOf(partner)
  const name = partnerName(partner)
  const h = hearts(partner.affection)
  const canPet = canPetToday(partner)
  const line = event?.text ?? moodLine(partner, mood)
  const rotom = useTypewriter(line, { speed: 26 })

  // Every tap changes its emotion; the first of the day is the daily visit; too many annoy it.
  const pet = () => {
    const result = interactPartner()
    const e = MOODS[result.emotion] ?? MOODS.content
    if (result.gained) {
      clearChange()
      playPokemonCry(partner)
      sfxStart()
      setHeartsBurst((n) => n + 1)
      const streak = getPartner()?.streak ?? 1
      setEvent({
        emoji: e.emoji,
        anim: 'hop',
        key: Date.now(),
        text: `${name} loves the attention! Affection +${result.gained}${streak >= 3 ? ` (${streak}-day streak bonus!)` : ''}. Bzzt!`,
      })
    } else if (result.overdone) {
      sfxGrumble()
      buzzPhone([90])
      setEvent({
        emoji: e.emoji,
        anim: 'shake',
        key: Date.now(),
        text: `${name} is getting ${e.label.toLowerCase()}! That's too much poking${result.lost ? `: affection −${result.lost}` : ''}. Give it some space! Zzt.`,
      })
    } else {
      playPokemonCry(partner, { volume: 0.6 })
      const reactions = {
        love: `${name} snuggles up to you! It adores you!`,
        happy: `${name} smiles at you!`,
        excited: `${name} bounces around excitedly!`,
        playful: `${name} wants to play! It's ready for an adventure!`,
        content: `${name} seems relaxed.`,
        bored: `${name} yawns… it looks bored.`,
        grumpy: `${name} looks grumpy. Maybe it's had enough for now.`,
        lonely: `${name} looks at you a little sadly…`,
      }
      setEvent({
        emoji: e.emoji,
        anim: e.tone === 'positive' ? 'hop' : e.tone === 'negative' ? 'peek' : 'sway',
        key: Date.now(),
        text: `${reactions[result.emotion] ?? `${name} looks at you.`} Bzzt!`,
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
            {heldIds(partner).length > 0 ? (
              // holding items: the same picture as the Box list's, with every effect (silhouettes,
              // Z-aura, Tera crystal, the Seed of Mastery's film…)
              <BoxPortrait p={partner} room />
            ) : (
              <img
                className={`partner__sprite${partner.shiny ? ' is-shiny' : ''}${stillPic ? ' is-still' : ''}`}
                onLoad={(event) => setStillPic(!event.currentTarget.src.endsWith('.gif'))}
                src={gif(partner.form ?? partner.id, partner.shiny)}
                onError={(event) => {
                  // no animated sprite for this form: the still one
                  if (event.currentTarget.src.endsWith('.gif')) event.currentTarget.src = still(partner.form ?? partner.id, partner.shiny)
                }}
                alt={name}
                crossOrigin="anonymous"
                draggable="false"
              />
            )}
            <span className="partner__shadow" aria-hidden="true" />
          </button>
          {partner.shiny && <ShinySparkles />}
          {heldIds(partner).length > 0 && (
            <span className="partner__held" aria-label="Held items">
              {heldIds(partner).map((id) => (
                <img key={id} src={itemSprite(id)} alt={ITEMS[id]?.name ?? id} title={ITEMS[id]?.name ?? id} width="30" height="30" />
              ))}
            </span>
          )}
          {heartsBurst > 0 && (
            <span className="partner__hearts" key={heartsBurst} aria-hidden="true">
              {['❤️', '💖', '❤️', '💕', '❤️'].map((heart, i) => (
                <span key={i} style={{ '--i': i }}>
                  {heart}
                </span>
              ))}
            </span>
          )}
          {isResting(partner) ? (
            <span className="pc-box__hint">Resting with Chansey · {formatTime(restLeft(partner))}</span>
          ) : (
            canPet && <span className="pc-box__hint">Tap {name}!</span>
          )}
        </div>
      </section>

      <section className="partner-card">
        <div className="partner-card__head">
          <div>
            <span className="partner-card__name">
              {name}
              {partner.shiny && (
                <span className="caught-card__shiny" title="Shiny">
                  {' '}
                  ✨
                </span>
              )}{' '}
              <span className="partner-card__lv">Lv. {partner.level}</span>
            </span>
            <span className="partner-card__species">
              {partner.special === 'experimentchu' ? 'Special Alolan Raichu · ' : partner.nickname ? `${partner.species} · ` : ''}EXP {partner.exp}/{expToNext(partner.level)}
            </span>
          </div>
          {partner.special ? (
            // (a one-of-a-kind Pokémon's name is fixed)
            <span className="partner-card__special" title="A one-of-a-kind Pokémon: its name can't be changed">
              ★ Special
            </span>
          ) : (
            <button type="button" className="rotom-pick__again partner-card__rename" onClick={() => setRenaming((v) => !v)}>
              Rename
            </button>
          )}
        </div>
        {renaming && !partner.special && (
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
        <PartnerStats partner={partner} />
        <PartnerAbility partner={partner} />
        <KnownMoves partner={partner} />
        <HeldItem partner={partner} />
        <BagSummary />
        <EvolveItems partner={partner} />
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
            <span>
              {box.length
                ? `Release ${name}? ${partnerName(box[0])} from your Box will become your partner.`
                : `Release ${name} and choose a new partner? Its affection will be lost.`}
            </span>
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
      <CaughtList />
    </>
  )
}

// ---------- The Pokémon you've caught ----------

function CaughtList() {
  const box = useBox()
  const swap = (index) => {
    const next = switchPartner(index)
    if (!next) return
    sfxFlash()
    buzzPhone([40, 50, 40])
    playPokemonCry(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  return (
    <section className="caught" aria-label="Your Pokémon">
      <h2 className="caught__title">
        Your Pokémon <span>{box.length}</span>
      </h2>
      {box.length === 0 ? (
        <p className="caught__empty">
          Catch wild Pokémon in the Adventure: open the Bag in a battle and throw a Poké Ball (weaken it first!). One of each
          Pokémon. They’ll wait for you here.
        </p>
      ) : (
        <ul className="caught__list">
          {box.map((p, i) => (
            <li key={`${p.id}-${i}`} className="caught-card">
              <BoxPortrait p={p} />
              <b>
                {partnerName(p)}
                {p.shiny && (
                  <span className="caught-card__shiny" title="Shiny">
                    {' '}
                    ✨
                  </span>
                )}
              </b>
              <span>
                Lv. {p.level}
                {p.gift && (
                  <span className="caught-card__gift" title={`Mystery Gift: ${p.gift}`}>
                    {' '}
                    🎁
                  </span>
                )}
              </span>
              <button type="button" onClick={() => swap(i)}>
                Make partner
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

// Your Poké Dollars and Bag at a glance
function BagSummary() {
  const bag = useBag()
  const owned = ALL_ITEMS.filter((id) => bag.items[id])
  return (
    <div className="bag-summary">
      <span className="partner-moves__title">Bag</span>
      <div className="bag-summary__row">
        <span className="bag-summary__money">
          <span className="bag-money__coin" aria-hidden="true">
            ₽
          </span>
          {formatMoney(bag.money)}
        </span>
        {owned.map((id) => (
          <span key={id} className="bag-summary__item" title={ITEMS[id].name}>
            <img src={itemSprite(id)} alt={ITEMS[id].name} width="30" height="30" />×{bag.items[id]}
          </span>
        ))}
        {!owned.length && <span className="bag-summary__empty">No items yet</span>}
      </div>
    </div>
  )
}

// The 4 moves your partner knows (it learns new ones as it levels up in the Adventure).
function KnownMoves({ partner }) {
  const moves = usePartnerMoves(partner)
  if (!moves) return null
  return (
    <div className="partner-moves">
      <span className="partner-moves__title">Moves</span>
      <ul>
        {moves.map((m) => (
          <li key={m.id} style={typeStyle(m.type)}>
            <b>{m.name}</b>
            <span>
              <CategoryIcon category={m.category} size={13} /> {m.category === 'status' ? 'Status' : `Pow ${m.power}`} · PP{' '}
              {m.pp}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

const formatTime = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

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
