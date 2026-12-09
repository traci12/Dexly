import { useEffect, useRef, useState } from 'react'

import AppTabBar from '../../components/AppTabBar.jsx'
import RibbonIcon from '../../components/RibbonIcon.jsx'
import { HYPER_RIBBON, ribbonById, TRAINING_RIBBON } from '../../lib/ribbons.js'
import useBag from '../../hooks/useBag.js'
import usePartner from '../../hooks/usePartner.js'
import { hpAt, statAt } from '../../lib/battle.js'
import { itemSprite } from '../../lib/bag.js'
import { buzzPhone } from '../../lib/buzz.js'
import { loadDexStats, savedDexStats } from '../../lib/dexStats.js'
import { getPartner, partnerName } from '../../lib/partner.js'
import { battleSprite, SPRITES } from '../../lib/pokeapi.js'
import { sfxBlip, sfxClick, sfxFire, sfxGrumble, sfxHeal, sfxHit, sfxLevelUp, sfxShiny, sfxSplash, sfxStat, sfxWind } from '../../lib/sfx.js'
import {
  BONUS,
  bonusLuck,
  bonusMult,
  bonusResult,
  BOTTLE_CAP,
  canHyperTrain,
  canTrain,
  EV_STAT_MAX,
  EV_TOTAL_MAX,
  evsOf,
  evTotal,
  GOLD,
  HYPER_LEVEL,
  hyperTrain,
  IV_MAX,
  ivsOf,
  MAIN_GAIN,
  maxPlan,
  maxTrain,
  REEL,
  STAT_LABELS,
  stationOf,
  STATIONS,
  stopAt,
  TICKET,
  train,
} from '../../lib/training.js'
import PCTabs from './PCTabs.jsx'
import '../Dex/Dex.css'
import './PartnerPC.css'
import './Training.css'

// The PC's Training tab (#/training): your partner's gym — see lib/training.js.

const TRAIN_MS = 2800 // the training scene, before its result
const SPIN_MS = 85 // a Bonus Try reel moves on a symbol this often
const valueAt = (base, i, level, iv, ev) => (i === 0 ? hpAt(base, level, iv, ev) : statAt(base, level, iv, ev))
const still = (id, shiny) => `${SPRITES}/${shiny ? 'shiny/' : ''}${id}.png`

// each station's sound as it trains (a few times through the scene)
const TRAIN_SFX = {
  1: () => sfxHit(1.2),
  2: () => sfxHit(0.6),
  3: () => sfxFire(),
  4: () => sfxSplash(),
  5: () => sfxWind(),
  0: () => sfxHeal(),
}

function Symbol({ value }) {
  if (value === GOLD) return <img src={itemSprite('big-nugget')} alt="Gold" className="bonus-reel__gold" />
  return <span aria-label={stationOf(value).name}>{stationOf(value).icon}</span>
}

export default function TrainingScreen() {
  const partner = usePartner()
  const bag = useBag()
  const [dexStats, setDexStats] = useState(savedDexStats)
  const [session, setSession] = useState(null) // { key, stat, stage: 'train' | 'result' | 'bonus' | 'done', before, main, mult }
  const [line, setLine] = useState(null)
  const [capPick, setCapPick] = useState(null) // the stat you're about to Hyper Train
  const [hyperFx, setHyperFx] = useState(null)
  const [asking, setAsking] = useState(null) // the station you tapped: train once, or max train?
  const [ribbonFx, setRibbonFx] = useState(null) // a ribbon just earned here: its id
  const timers = useRef([])
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  useEffect(() => {
    if (dexStats) return undefined
    let alive = true
    loadDexStats()
      .then((data) => alive && setDexStats(data))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [dexStats])

  // ---------- the Bonus Try's reels ----------
  const [tick, setTick] = useState(0)
  const [stops, setStops] = useState([]) // the symbols the reels stopped on
  const luck = useRef('none')
  const spinning = session?.stage === 'bonus' && stops.length < 3
  useEffect(() => {
    if (!spinning) return undefined
    const timer = setInterval(() => setTick((t) => t + 1), SPIN_MS)
    return () => clearInterval(timer)
  }, [spinning])
  const offsets = [0, 3, 5]
  const showing = (reel) => (reel < stops.length ? REEL.indexOf(stops[reel]) : (tick + offsets[reel]) % REEL.length)

  // all 510 EVs → the Training Ribbon; every IV 31 → the Hyper Trained Ribbon (lib/partner.js gives
  // them): shown here the moment it's earned — after the training scene, if one's playing
  const had = useRef(null)
  const ribbons = (partner?.ribbons ?? []).filter((id) => id === TRAINING_RIBBON || id === HYPER_RIBBON)
  const ribbonKey = `${partner?.uid}:${ribbons.join(',')}`
  const waitScene = session && session.stage !== 'done' && session.stage !== 'result'
  useEffect(() => {
    const seen = had.current
    if (!seen || seen.uid !== partner?.uid) {
      had.current = { uid: partner?.uid, ids: ribbons }
      return undefined
    }
    const fresh = ribbons.find((id) => !seen.ids.includes(id))
    if (!fresh || waitScene) return undefined
    had.current = { uid: partner?.uid, ids: ribbons }
    const timer = setTimeout(() => {
      setRibbonFx(fresh)
      sfxShiny()
      buzzPhone([60, 40, 60, 40, 300])
    }, 600)
    return () => clearTimeout(timer)
  }, [ribbonKey, waitScene]) // eslint-disable-line react-hooks/exhaustive-deps

  const tickets = bag.items[TICKET] ?? 0
  const caps = bag.items[BOTTLE_CAP] ?? 0

  if (!partner) {
    return (
      <Shell>
        <p className="training-empty">Choose a partner first (PC Box) — then bring it here to train! Bzzt!</p>
      </Shell>
    )
  }
  const name = partnerName(partner)
  const look = partner.form ?? partner.id
  const base = dexStats?.stats[look] ?? dexStats?.stats[partner.id] ?? null
  const evs = evsOf(partner)
  const ivs = ivsOf(partner)
  const total = evTotal(partner)
  const allDone = total >= EV_TOTAL_MAX
  const valueOf = (i, list = evs) => (base ? valueAt(base[i], i, partner.level, ivs[i], list[i]) : null)

  // a station tapped: Rotom asks — one session (with a Bonus Try after), or max train it?
  const pick = (stat) => {
    if (session) return
    if (tickets < 1) {
      sfxGrumble()
      setLine('No Training Tickets! Win Gym rematches — once you’re a region’s Champion — to get some. Zzt.')
      return
    }
    if (!canTrain(partner, stat)) return
    sfxClick()
    setAsking(stat)
  }

  // `max`: every session it takes to max the stat (or all your tickets), at once — no Bonus Try
  const start = (stat, max = false) => {
    setAsking(null)
    if (session || !canTrain(partner, stat)) return
    const result = max ? maxTrain(stat) : train(stat)
    if (!result) return
    const st = stationOf(stat)
    sfxClick()
    setLine(max ? `Max training! ${name} ${st.verb} — ${result.sessions} sessions in a row! Bzzt!` : `${name} ${st.verb}! Bzzt!`)
    setSession({ key: Date.now(), stat, stage: 'train', ...result, mult: 1, max })
    for (let i = 0; i < 4; i++) later(() => TRAIN_SFX[stat](), 350 + i * 600)
    later(() => {
      sfxStat(true)
      buzzPhone([40, 40, 80])
      setSession((s) => s && { ...s, stage: max ? 'done' : 'result' })
      setLine(
        max
          ? `${result.sessions} Training Ticket${result.sessions > 1 ? 's' : ''} used — ${name}’s ${STAT_LABELS[stat]} EVs +${result.main}${evsOf(getPartner())[stat] >= EV_STAT_MAX ? ' — maxed!' : '!'} (No Bonus Try with max training.) Zzt!`
          : `${name}’s ${STAT_LABELS[stat]} EVs +${result.main}! Try the Bonus Try? Three of a kind multiplies it — a miss halves it! Zzt!`,
      )
    }, TRAIN_MS)
  }

  const startBonus = () => {
    luck.current = bonusLuck()
    setStops([])
    setTick(0)
    sfxBlip()
    setSession((s) => s && { ...s, stage: 'bonus' })
    setLine('Bonus Try! Tap STOP for each reel — three of a kind! Bzzt!')
  }

  const stopReel = () => {
    if (!spinning || !session) return
    const reel = stops.length
    const at = stopAt(reel, showing(reel), stops[0] ?? null, luck.current)
    const next = [...stops, REEL[at]]
    setStops(next)
    sfxBlip()
    buzzPhone([20])
    if (next.length < 3) return
    const mult = bonusMult(next, session.stat)
    const result = bonusResult(session.stat, session.before, mult)
    if (!result) return
    later(() => {
      if (mult >= BONUS.gold) {
        sfxShiny()
        buzzPhone([60, 40, 60, 40, 300])
      } else if (mult > 1) {
        sfxLevelUp()
        buzzPhone([60, 40, 120])
      } else sfxGrumble()
      setSession((s) => s && { ...s, stage: 'done', mult, main: result.main })
      const gained = `${STAT_LABELS[session.stat]} +${result.main}`
      setLine(
        mult >= BONUS.gold
          ? `GOLD! ×${mult}! ${name}’s EVs: ${gained}! KZZZT!`
          : mult > 1
            ? `Three of a kind — ×${mult}! ${name}’s EVs: ${gained}! Bzzt-bzzt!`
            : `No match… ×${mult}. ${name}’s EVs: ${gained}. Zzt.`,
      )
    }, 450)
  }

  const finish = () => {
    sfxClick()
    setSession(null)
    setStops([])
    setLine(null)
  }

  const hyper = (stat) => {
    if (!hyperTrain(stat)) return
    setCapPick(null)
    sfxShiny()
    buzzPhone([60, 40, 60, 40, 200])
    setHyperFx({ stat, key: Date.now() })
    later(() => setHyperFx(null), 2200)
    setLine(`Hyper Training! ${name}’s ${STAT_LABELS[stat]} IV is now ${IV_MAX} — the best there is! Bzzt!`)
  }

  const st = session ? stationOf(session.stat) : null
  return (
    <Shell>
      <section className="training-hero" aria-label={`${name}’s training`}>
        <img
          className={`training-hero__mon${partner.shiny ? ' is-shiny' : ''}`}
          src={battleSprite(look, { shiny: partner.shiny })}
          onError={(e) => {
            if (e.currentTarget.src.endsWith('.gif')) e.currentTarget.src = still(look, partner.shiny)
          }}
          alt=""
          crossOrigin="anonymous"
        />
        <div className="training-hero__info">
          <b>{name}</b>
          <small>Lv. {partner.level}</small>
          <span className="training-total" aria-label={`EVs ${total} of ${EV_TOTAL_MAX}`}>
            <span style={{ width: `${(total / EV_TOTAL_MAX) * 100}%` }} />
            <em>
              EVs {total}/{EV_TOTAL_MAX}
            </em>
          </span>
          <span className="training-items">
            <span title="Training Tickets">
              <img src={itemSprite(TICKET)} alt="" width="22" height="22" />×{tickets}
            </span>
            <span title="Silver Bottle Caps">
              <img src={itemSprite(BOTTLE_CAP)} alt="" width="22" height="22" />×{caps}
            </span>
          </span>
        </div>
      </section>

      <p className="training-line" aria-live="polite">
        {line ??
          (allDone
            ? `${name} has trained all it can — all ${EV_TOTAL_MAX} EVs! Zzt!`
            : tickets
              ? `Pick a station — one Training Ticket a session. Each trains its own stat only: +${MAIN_GAIN} EVs. Bzzt!`
              : 'No Training Tickets yet. Become a region’s Champion, then win its Gym rematches — 2 tickets each! Zzt.')}
      </p>

      <ul className="training-stations">
        {STATIONS.map((s) => {
          const maxed = evs[s.stat] >= EV_STAT_MAX
          const open = canTrain(partner, s.stat)
          return (
            <li key={s.stat}>
              <button
                type="button"
                className="station"
                style={{ '--station': s.color }}
                disabled={!open || !tickets || Boolean(session)}
                onClick={() => pick(s.stat)}
              >
                <span className="station__icon" aria-hidden="true">
                  {s.icon}
                </span>
                <span className="station__name">{s.name}</span>
                <span className="station__stat">
                  {STAT_LABELS[s.stat]} <b>{valueOf(s.stat) ?? '—'}</b>
                  {ivs[s.stat] >= IV_MAX && <i className="station__iv">IV 31</i>}
                </span>
                <span className="station__bar" aria-label={`${evs[s.stat]} of ${EV_STAT_MAX} EVs`}>
                  <span style={{ width: `${(evs[s.stat] / EV_STAT_MAX) * 100}%` }} />
                </span>
                <span className="station__ev">
                  {maxed ? 'MAX' : `${evs[s.stat]}/${EV_STAT_MAX}`} · +{MAIN_GAIN} EVs
                </span>
                {!open && <span className="station__done">{maxed ? 'Maxed!' : 'All EVs used'}</span>}
              </button>
            </li>
          )
        })}
      </ul>

      <section className="hyper" aria-label="Hyper Training">
        <h2 className="training-title">
          <img src={itemSprite(BOTTLE_CAP)} alt="" width="26" height="26" /> Hyper Training
        </h2>
        <p className="hyper__about">
          A Silver Bottle Cap makes one stat’s IV {IV_MAX} — the best there is.{' '}
          {partner.level < HYPER_LEVEL ? `${name} needs to be Lv. ${HYPER_LEVEL} or higher.` : ''} Win a region’s League again
          as its Champion to get one.
        </p>
        <div className="hyper__stats">
          {STAT_LABELS.map((label, i) => {
            const done = ivs[i] >= IV_MAX
            return (
              <button
                key={label}
                type="button"
                className={`hyper__stat${done ? ' is-done' : ''}${capPick === i ? ' is-picked' : ''}${hyperFx?.stat === i ? ' is-fx' : ''}`}
                disabled={done || !caps || !canHyperTrain(partner, i)}
                onClick={() => setCapPick((on) => (on === i ? null : i))}
              >
                <span>{label}</span>
                <b>IV {ivs[i]}</b>
              </button>
            )
          })}
        </div>
        {capPick !== null && (
          <div className="hyper__confirm">
            <span>
              Use a Silver Bottle Cap on {name}’s {STAT_LABELS[capPick]}?
            </span>
            <button type="button" className="training-btn" onClick={() => hyper(capPick)}>
              Hyper Train
            </button>
            <button type="button" className="training-btn is-ghost" onClick={() => setCapPick(null)}>
              Not now
            </button>
          </div>
        )}
      </section>

      {asking !== null && !session && (
        <div className="gym" role="dialog" aria-modal="true" aria-label={`${stationOf(asking).name}: how to train`}>
          {(() => {
            const s = stationOf(asking)
            const plan = maxPlan(partner, asking, tickets)
            const reach =
              evs[asking] + plan.gain >= EV_STAT_MAX ? ' — maxed' : total + plan.gain >= EV_TOTAL_MAX ? ` — all ${EV_TOTAL_MAX} EVs used` : ' (all your tickets)'
            return (
              <div className="train-ask" style={{ '--station': s.color }}>
                <span className="station__icon" aria-hidden="true">
                  {s.icon}
                </span>
                <b>{s.name}</b>
                <small>
                  {STAT_LABELS[asking]} EVs {evs[asking]}/{EV_STAT_MAX} · {tickets} ticket{tickets === 1 ? '' : 's'}
                </small>
                <button type="button" className="train-ask__opt" onClick={() => start(asking)}>
                  <span>Train once</span>
                  <small>1 ticket · +{Math.min(MAIN_GAIN, plan.gain)} EVs · Bonus Try after</small>
                </button>
                <button type="button" className="train-ask__opt is-max" onClick={() => start(asking, true)} disabled={plan.sessions < 2}>
                  <span>Max train</span>
                  <small>
                    {plan.sessions} ticket{plan.sessions === 1 ? '' : 's'} · +{plan.gain} EVs{reach} · no Bonus Try
                  </small>
                </button>
                <button type="button" className="training-btn is-ghost" onClick={() => setAsking(null)}>
                  Cancel
                </button>
              </div>
            )
          })()}
        </div>
      )}

      {ribbonFx && !session && (
        <button type="button" className="gym ribbon-won" onClick={() => setRibbonFx(null)} aria-label="Close">
          <span className="ribbon-won__card">
            <RibbonIcon id={ribbonFx} size={96} />
            <b>{ribbonById(ribbonFx)?.name}!</b>
            <small>{ribbonById(ribbonFx)?.story}</small>
            <em>Tap to continue</em>
          </span>
        </button>
      )}

      {session && (
        <div className="gym" role="dialog" aria-modal="true" aria-label={`${st.name} training`}>
          <div className={`gym__scene is-${session.stat}${session.stage === 'train' ? ' is-training' : ''}`} style={{ '--station': st.color }} key={session.key}>
            <span className="gym__title">
              {st.icon} {st.name}
            </span>
            <span className="gym__props" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            <img
              className={`gym__mon${partner.shiny ? ' is-shiny' : ''}`}
              src={battleSprite(look, { shiny: partner.shiny })}
              onError={(e) => {
                if (e.currentTarget.src.endsWith('.gif')) e.currentTarget.src = still(look, partner.shiny)
              }}
              alt={name}
              crossOrigin="anonymous"
            />
            {session.stage !== 'train' && session.stage !== 'bonus' && (
              <span className="gym__gain">
                <b>
                  {STAT_LABELS[session.stat]} +{session.main}
                </b>
                {session.stage === 'done' && !session.max && <em className={session.mult > 1 ? 'is-win' : 'is-miss'}>×{session.mult}</em>}
                {session.max && <small>{session.sessions} sessions</small>}
              </span>
            )}
          </div>

          {session.max && session.stage === 'done' ? (
            <div className="gym__actions">
              <p>
                {STAT_LABELS[session.stat]} {valueOf(session.stat, session.before)} → <b>{valueOf(session.stat)}</b>
              </p>
              <button type="button" className="training-btn gym__done" onClick={finish}>
                Done
              </button>
            </div>
          ) : session.stage === 'bonus' || session.stage === 'done' ? (
            <div className="bonus" aria-label="Bonus Try">
              <div className="bonus__reels">
                {[0, 1, 2].map((reel) => (
                  <span key={reel} className={`bonus-reel${reel < stops.length ? ' is-stopped' : ''}`}>
                    <Symbol value={REEL[showing(reel)]} />
                  </span>
                ))}
              </div>
              {session.stage === 'bonus' ? (
                <button type="button" className="bonus__stop" onClick={stopReel} disabled={!spinning}>
                  STOP {stops.length + 1 <= 3 ? `(${stops.length + 1}/3)` : ''}
                </button>
              ) : (
                <button type="button" className="training-btn gym__done" onClick={finish}>
                  Done
                </button>
              )}
              <small className="bonus__key">
                3 × {st.icon} ×{BONUS.trained} · 3 of another ×{BONUS.other} · 3 gold ×{BONUS.gold} · miss ×{BONUS.miss}
              </small>
            </div>
          ) : session.stage === 'result' ? (
            <div className="gym__actions">
              <p>
                {STAT_LABELS[session.stat]} {valueOf(session.stat, session.before)} → <b>{valueOf(session.stat)}</b>
              </p>
              <button type="button" className="bonus__try" onClick={startBonus}>
                🎰 Bonus Try!
              </button>
              <button type="button" className="training-btn is-ghost" onClick={finish}>
                Keep it — done
              </button>
            </div>
          ) : (
            <p className="gym__wait">Training…</p>
          )}
        </div>
      )}
    </Shell>
  )
}

function Shell({ children }) {
  return (
    <div className="app pc-app">
      <header className="quiz-bar">
        <h1 className="quiz-bar__title">PC</h1>
      </header>
      <main className="quiz-body pc-body training-page">
        <PCTabs active="training" />
        {children}
      </main>
      <AppTabBar active="pc" />
    </div>
  )
}
