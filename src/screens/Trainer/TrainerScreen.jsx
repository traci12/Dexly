import { useEffect, useState } from 'react'

import rotomPhone from '../../assets/icons/rotom-phone.webp'
import AppTabBar from '../../components/AppTabBar.jsx'
import CloudSave from './CloudSave.jsx'
import BadgeIcon from '../../components/BadgeIcon.jsx'
import { HallOfFameCase } from '../../components/HallOfFame.jsx'
import LeaderDex from '../../components/LeaderDex.jsx'
import RibbonButton from '../../components/RibbonButton.jsx'
import RibbonIcon from '../../components/RibbonIcon.jsx'
import { useFriends } from '../../lib/friends.js'
import { MARKS, RIBBONS } from '../../lib/ribbons.js'
import RotomPick from '../../components/RotomPick.jsx'
import TrainerNameDialog from '../../components/TrainerNameDialog.jsx'
import useBag from '../../hooks/useBag.js'
import useBox from '../../hooks/useBox.js'
import useDexProgress from '../../hooks/useDexProgress.js'
import useMysteryGifts from '../../hooks/useMysteryGifts.js'
import usePartner from '../../hooks/usePartner.js'
import useTrainerStats from '../../hooks/useTrainerStats.js'
import { REGIONS } from '../../lib/adventure.js'
import { formatMoney } from '../../lib/bag.js'
import { championships, GYM_COUNT, gymsOf, LEAGUES, progressOf, totalBadges, useLeague } from '../../lib/league.js'
import { partnerName, starterType } from '../../lib/partner.js'
import { loadDexList, SPRITES } from '../../lib/pokeapi.js'
import { GENDERS, saveTrainerProfile, trainerArt, useTrainerProfile } from '../../lib/trainerProfile.js'
import '../Dex/Dex.css'
import '../PC/PartnerPC.css'
import './TrainerScreen.css'

const day = (iso) =>
  iso
    ? new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : '—'
const count = (n) => (n ?? 0).toLocaleString('en-US')

// A Trainer ID from your name and first day (always the same for you), like the games' ID No.
const trainerId = (name, since) => {
  let h = 7
  for (const ch of `${name}|${since}`) h = (h * 31 + ch.charCodeAt(0)) % 100000
  return String(h).padStart(5, '0')
}

/** Trainer (its own tab): your Trainer card and record — and Ask Rotom. */
export default function TrainerScreen() {
  const partner = usePartner()
  const box = useBox()
  const bag = useBag()
  const dex = useDexProgress()
  const stats = useTrainerStats()
  const gifts = useMysteryGifts()
  const league = useLeague()
  const starter = starterType() // (Unova's first Gym depends on your starter)
  const me = useTrainerProfile()
  const name = me.name
  const look = GENDERS.find((g) => g.id === me.gender)
  const [renaming, setRenaming] = useState(false)
  const [asking, setAsking] = useState(false)
  const [items, setItems] = useState(null)
  const friendCount = useFriends().friends.length

  useEffect(() => {
    let alive = true
    loadDexList()
      .then((data) => alive && setItems(data.items))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  const saveProfile = (profile) => {
    saveTrainerProfile(profile)
    setRenaming(false)
  }

  const owned = [partner, ...box].filter(Boolean)
  const shinies = owned.filter((p) => p.shiny).length
  const topLevel = owned.reduce((top, p) => Math.max(top, p.level ?? 0), 0)
  const trainerBattles = stats.trainerWins + stats.trainerLosses
  const winRate = trainerBattles ? Math.round((stats.trainerWins / trainerBattles) * 100) : null

  const battles = [
    {
      label: 'Pokémon defeated',
      value: count(stats.foesDefeated),
      icon: '💥',
      hint: 'Wild & Trainers’ Pokémon',
    },
    { label: 'Trainers defeated', value: count(stats.trainerWins), icon: '🏆' },
    { label: 'Lost to Trainers', value: count(stats.trainerLosses), icon: '💫' },
    { label: 'Trainer win rate', value: winRate === null ? '—' : `${winRate}%`, icon: '📈' },
    { label: 'Wild battles won', value: count(stats.wildWins), icon: '🌿' },
    { label: 'Lost to wild Pokémon', value: count(stats.wildLosses), icon: '🩹' },
    { label: 'Got away', value: count(stats.runs), icon: '💨' },
    { label: 'Prize money won', value: formatMoney(stats.prizeMoney), icon: '💰' },
  ]
  const crowns = championships(league)
  const leagueStats = [
    { label: 'Badges', value: `${totalBadges(league)}/${Object.keys(LEAGUES).length * GYM_COUNT}`, icon: '🏅' },
    { label: 'Gym Leaders beaten', value: count(stats.gymWins), icon: '🏟' },
    { label: 'Elite Four beaten', value: count(stats.eliteWins), icon: '⚔️' },
    { label: 'Rematches won', value: count(stats.rematchWins), icon: '🔥', hint: 'Once you’re a region’s Champion' },
    {
      label: 'Championships',
      value: count(crowns.length),
      icon: '👑',
      hint: crowns.length ? crowns.map((r) => REGIONS.find((x) => x.id === r)?.name).join(', ') : undefined,
    },
  ]
  // ribbons on the Pokémon you own: how many of each
  // (and the legendaries' own marks)
  const ribbonCounts = [...RIBBONS, ...MARKS].map((r) => ({ ...r, count: owned.filter((p) => p.ribbons?.includes(r.id)).length }))
  const ribbonTotal = ribbonCounts.reduce((sum, r) => sum + r.count, 0)
  const championTotal = ribbonCounts.filter((r) => r.id.startsWith('champion-')).reduce((sum, r) => sum + r.count, 0)
  const markTotal = ribbonCounts.filter((r) => r.kind === 'mark').reduce((sum, r) => sum + r.count, 0)
  leagueStats.push({ label: 'Champion Ribbons', value: count(championTotal), icon: '🎀', hint: 'On the Pokémon you own' })
  leagueStats.push({ label: 'Marks', value: count(markTotal), icon: '✦', hint: 'Each legendary and Hisui Noble you catch carries its own' })
  const collection = [
    { label: 'Pokémon caught', value: count(stats.catches), icon: '🎯' },
    { label: 'Pokémon owned', value: count(owned.length), icon: '📦' },
    {
      label: 'Shiny Pokémon',
      value: count(shinies),
      icon: '✨',
      hint: `${count(stats.shinyCatches)} caught · ${count(stats.shiniesSeen)} met`,
    },
    { label: 'Pokédex caught', value: count(dex.caught.length), icon: '📕', hint: `${count(dex.seen.length)} seen` },
    { label: 'Evolutions', value: count(stats.evolutions), icon: '🧬' },
    { label: 'Best DexNav chain', value: count(stats.bestChain), icon: '⛓' },
    { label: 'Highest level', value: topLevel ? `Lv. ${topLevel}` : '—', icon: '⭐' },
    { label: 'Mystery Gifts', value: count(gifts.received.length), icon: '🎁' },
  ]

  return (
    <div className="app pc-app">
      <header className="quiz-bar">
        <h1 className="quiz-bar__title">Trainer</h1>
      </header>
      <main className="quiz-body pc-body trainer-body">
        {/* the Trainer card */}
        <section className="trainer-card" aria-label="Trainer card">
          <span className="trainer-card__label">Trainer Card</span>
          <span className="trainer-card__id">ID No. {trainerId(name, stats.since)}</span>
          <span className="trainer-card__me" aria-hidden="true">
            <img key={me.gender || 'none'} src={trainerArt(me.gender)} alt="" draggable="false" />
          </span>
          <div className="trainer-card__info">
            {name ? (
              <button
                type="button"
                className="trainer-card__name"
                onClick={() => setRenaming(true)}
                title="Change your gender (your name can't be changed)"
              >
                {name}
                {look && (
                  <span className={`trainer-card__gender trainer-card__gender--${look.id}`} title={look.label}>
                    {look.symbol}
                  </span>
                )}
                <span aria-hidden="true">✎</span>
              </button>
            ) : (
              <button type="button" className="trainer-card__set" onClick={() => setRenaming(true)}>
                Set your name & gender
              </button>
            )}
            <span className="trainer-card__row">
              <small>Gender</small>
              <b>{look ? `${look.symbol} ${look.label}` : '—'}</b>
            </span>
            <span className="trainer-card__row">
              <small>Money</small>
              <b>{formatMoney(bag.money)}</b>
            </span>
            <span className="trainer-card__row">
              <small>Pokédex</small>
              <b>{count(dex.caught.length)}</b>
            </span>
            <span className="trainer-card__row" title="Catch every Pokémon for the Shiny Charm: shinies 3× as often">
              <small>Shiny Charm</small>
              <b>{bag.items['shiny-charm'] ? '✨ Yes' : `${count(dex.caught.filter((id) => id <= 1025).length)}/1,025`}</b>
            </span>
            <span className="trainer-card__row">
              <small>Since</small>
              <b>{day(partner?.chosenOn && partner.chosenOn < stats.since ? partner.chosenOn : stats.since)}</b>
            </span>
            {partner && (
              <span className="trainer-card__partner">
                <img
                  src={`${SPRITES}/${partner.shiny ? 'shiny/' : ''}${partner.form ?? partner.id}.png`}
                  alt=""
                  width="40"
                  height="40"
                />
                <span>
                  <small>Partner</small>
                  <b>{partnerName(partner)}</b> <span className="trainer-card__lv">Lv. {partner.level}</span>
                </span>
              </span>
            )}
          </div>
        </section>

        <StatGrid title="Battles" stats={battles} />
        <StatGrid title="Pokémon League" stats={leagueStats} />
        <HallOfFameCase league={league} />
        <LeaderDex />
        {/* your account: back up and restore your adventure */}
        <CloudSave trainer={name} />

        {/* Friends: other Trainers, by Friend Code */}
        <a className="trainer-rotom trainer-friends" href="#/friends">
          <span className="trainer-friends__icon" aria-hidden="true">
            👥
          </span>
          <span>
            <b>Friends{friendCount ? ` (${friendCount})` : ''}</b>
            <small>Your Friend Code, add friends by theirs, and see their Trainer cards.</small>
          </span>
        </a>

        <section className="badge-case" aria-label="Badge case">
          <h2 className="trainer-stats__title">Badge case</h2>
          <ul className="badge-case__list">
            {Object.entries(LEAGUES).map(([region, data]) => {
              const progress = progressOf(league, region)
              const earned = Object.keys(progress.badges).length
              return (
                <li key={region} className={`badge-case__row${progress.champion ? ' is-champion' : ''}`}>
                  <span className="badge-case__region">
                    <b>{REGIONS.find((r) => r.id === region)?.name}</b>
                    <small>
                      {progress.champion
                        ? progress.titleHeld === false
                          ? '🏆 Former Champion'
                          : '👑 Champion'
                        : `${earned}/${GYM_COUNT}`}
                    </small>
                  </span>
                  <span className="badge-case__badges">
                    {gymsOf(region, starter).map((g, i) => (
                      <BadgeIcon
                        key={g.badge}
                        type={g.type}
                        index={i}
                        crystal={data.trials}
                        earned={Boolean(progress.badges[i])}
                        region={region}
                        size={30}
                        title={`${g.badge}${progress.badges[i] ? '' : ' (not yet)'}`}
                      />
                    ))}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
        <section className="ribbon-case" aria-label="Ribbons">
          <h2 className="trainer-stats__title">Ribbons &amp; Marks</h2>
          {ribbonTotal ? (
            <ul className="ribbon-case__list">
              {ribbonCounts
                .filter((r) => r.count)
                .map((r) => (
                  <li key={r.id}>
                    {/* (tap it: Rotom tells you about it) */}
                    <RibbonButton id={r.id} className="ribbon-case__item">
                      <RibbonIcon id={r.id} size={40} />
                      <span>
                        <b>{r.name}</b>
                        <small>{r.kind === 'mark' ? r.story : `On ${r.count} Pokémon`}</small>
                      </span>
                    </RibbonButton>
                  </li>
                ))}
            </ul>
          ) : (
            <p className="ribbon-case__empty">
              Beat a region’s Elite Four and Champion: every Pokémon on your team gets that region’s Champion Ribbon. Catch a
              legendary: it carries its own mark.
            </p>
          )}
        </section>
        <StatGrid title="Collection" stats={collection} />

        {/* Ask Rotom: moved here from the tab bar */}
        <button type="button" className="trainer-rotom" onClick={() => setAsking(true)} disabled={!items}>
          <img src={rotomPhone} alt="" width="56" height="56" draggable="false" />
          <span>
            <b>Ask Rotom</b>
            <small>Can’t decide? Rotom picks a Pokémon for you to check out. Bzzt!</small>
          </span>
        </button>
        <p className="trainer-note">Battle and catch counts start from when the Trainer tab was added.</p>
      </main>
      <AppTabBar active="trainer" />
      {asking && items && <RotomPick pool={items} onClose={() => setAsking(false)} />}
      {renaming && (
        <TrainerNameDialog
          current={name}
          gender={me.gender}
          onSave={saveProfile}
          onClose={() => setRenaming(false)}
          lockName={Boolean(name)}
        />
      )}
    </div>
  )
}

function StatGrid({ title, stats }) {
  return (
    <section className="trainer-stats" aria-label={title}>
      <h2 className="trainer-stats__title">{title}</h2>
      <ul className="trainer-stats__grid">
        {stats.map((s) => (
          <li key={s.label} className="trainer-stat" title={s.hint}>
            <span className="trainer-stat__icon" aria-hidden="true">
              {s.icon}
            </span>
            <b className="trainer-stat__value">{s.value}</b>
            <span className="trainer-stat__label">{s.label}</span>
            {s.hint && <small className="trainer-stat__hint">{s.hint}</small>}
          </li>
        ))}
      </ul>
    </section>
  )
}
