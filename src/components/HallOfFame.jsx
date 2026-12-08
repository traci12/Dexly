import { useEffect } from 'react'
import { createPortal } from 'react-dom'

import RibbonIcon from './RibbonIcon.jsx'
import { REGIONS } from '../lib/adventure.js'
import { LEAGUES, progressOf } from '../lib/league.js'
import { SPRITES } from '../lib/pokeapi.js'
import { sfxHallOfFame } from '../lib/sfx.js'
import './HallOfFame.css'

const still = (p) => `${SPRITES}/${p.shiny ? 'shiny/' : ''}${p.id}.png`
const moving = (p) => `${SPRITES}/other/showdown/${p.shiny ? 'shiny/' : ''}${p.id}.gif`
const regionName = (id) => REGIONS.find((r) => r.id === id)?.name ?? id
const day = (iso) =>
  iso
    ? new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : ''
// a little confetti: colors and spots (the same every time)
const CONFETTI = Array.from({ length: 28 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: ((i * 53) % 100) / 40,
  color: ['#ffd43b', '#e3350d', '#ffffff', '#ff8a3d', '#5fe3ff'][i % 5],
  spin: i % 2 ? 1 : -1,
}))

/**
 * You're the Champion: your team enters the Hall of Fame — a gold hall, each Pokémon stepping up
 * one by one with its name and level, confetti and a fanfare. Tap to carry on.
 */
export function HallOfFameScene({ region, team, ribbon, beat = [], defense = false, onClose }) {
  useEffect(() => {
    sfxHallOfFame()
  }, [])
  return createPortal(
    <div className="hof" role="dialog" aria-modal="true" aria-label="Hall of Fame" onClick={onClose}>
      <div className="hof__rays" aria-hidden="true" />
      <div className="hof__confetti" aria-hidden="true">
        {CONFETTI.map((c, i) => (
          <i
            key={i}
            style={{ left: `${c.left}%`, animationDelay: `${c.delay}s`, background: c.color, '--spin': c.spin }}
          />
        ))}
      </div>
      <div className="hof__panel">
        <span className="hof__crown" aria-hidden="true">
          👑
        </span>
        <h2 className="hof__title">Hall of Fame</h2>
        <p className="hof__sub">
          {regionName(region)} Champion
          {beat.length ? (defense ? ` · title defended vs ${beat.join(' & ')}` : ` · beat ${beat.join(' & ')}`) : ''}
        </p>
        <ul className="hof__team">
          {team.map((p, i) => (
            <li
              key={p.uid ?? i}
              className={`hof__mon${p.shiny ? ' is-shiny' : ''}`}
              style={{ animationDelay: `${0.5 + i * 0.35}s` }}
            >
              <span className="hof__pedestal">
                <img
                  src={moving(p)}
                  alt=""
                  crossOrigin="anonymous"
                  onError={(event) => {
                    if (!event.currentTarget.src.endsWith(`/${p.id}.png`)) event.currentTarget.src = still(p)
                  }}
                />
              </span>
              <b>
                {p.name}
                {p.shiny && <span className="hof__shiny"> ✦</span>}
              </b>
              <small>Lv. {p.level}</small>
            </li>
          ))}
        </ul>
        {ribbon && (
          <p className="hof__ribbon">
            <RibbonIcon id={ribbon.id} size={34} />
            <span>
              Every Pokémon on your team got the <b>{ribbon.name}</b>!
            </span>
          </p>
        )}
        <button type="button" className="hof__go" onClick={onClose}>
          Continue
        </button>
      </div>
    </div>,
    document.body,
  )
}

/** The Hall of Fame on your Trainer card: every region you've been crowned in, with its teams. */
export function HallOfFameCase({ league }) {
  const halls = Object.keys(LEAGUES)
    .map((region) => ({ region, ...progressOf(league, region) }))
    .filter((r) => r.hall?.length)
  return (
    <section className="hof-case" aria-label="Hall of Fame">
      <h2 className="trainer-stats__title">Hall of Fame</h2>
      {halls.length ? (
        <ul className="hof-case__list">
          {halls.map(({ region, hall, champion, titleHeld, defenses }) => {
            const [latest, ...older] = [...hall].reverse()
            return (
              <li key={region} className="hof-case__region">
                <div className="hof-case__head">
                  <b>
                    {titleHeld === false ? '🏆' : '👑'} {regionName(region)}
                  </b>
                  <small>
                    {titleHeld === false ? 'Title lost — win it back!' : `Champion since ${day(champion)}`}
                    {defenses ? ` · ${defenses} defense${defenses === 1 ? '' : 's'}` : ''}
                  </small>
                </div>
                <HallEntry entry={latest} />
                {older.length > 0 && (
                  <details className="hof-case__older">
                    <summary>Earlier teams ({older.length})</summary>
                    {older.map((entry, i) => (
                      <HallEntry key={i} entry={entry} small />
                    ))}
                  </details>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="ribbon-case__empty">
          Beat a region’s Elite Four and Champion: your team is enrolled in the Hall of Fame here.
        </p>
      )}
    </section>
  )
}

function HallEntry({ entry, small = false }) {
  return (
    <div className={`hof-case__entry${small ? ' is-small' : ''}`}>
      <small className="hof-case__date">
        {day(entry.date)}
        {entry.beat?.length ? ` · ${entry.defense ? 'defended vs' : 'beat'} ${entry.beat.join(' & ')}` : ''}
      </small>
      <ul className="hof-case__team">
        {(entry.team ?? []).map((p, i) => (
          <li key={p.uid ?? i} title={`${p.name} · Lv. ${p.level}${p.shiny ? ' · shiny' : ''}`}>
            <img src={still(p)} alt={p.name} width={small ? 40 : 56} height={small ? 40 : 56} loading="lazy" />
            {!small && <span>Lv. {p.level}</span>}
            {p.shiny && (
              <i className="hof-case__shiny" aria-label="shiny">
                ✦
              </i>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
