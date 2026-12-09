import { useState } from 'react'

import { badgeArt } from '../lib/badgeArt.js'
import TrainerSprite from './TrainerSprite.jsx'
import { REGIONS } from '../lib/adventure.js'
import { leaderArt } from '../lib/leaderArt.js'
import { leaderDexCount, leadersOf, useLeaderDex } from '../lib/leaderDex.js'
import { leaderLine } from '../lib/leaderQuotes.js'
import { gymsOf, LEAGUES, titleOf, useLeague } from '../lib/league.js'
import { TYPE_COLORS } from '../lib/moveFx.js'
import { starterType } from '../lib/partner.js'
import { tmOf } from '../lib/tms.js'
import './League.css'
import './LeaderDex.css'

const regionName = (id) => REGIONS.find((r) => r.id === id)?.name ?? id
const typeName = (type) => type[0].toUpperCase() + type.slice(1)
const day = (iso) =>
  iso ? new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : null

function TypeTag({ type }) {
  return (
    <span className="league__type" style={{ background: TYPE_COLORS[type]?.[0], borderColor: TYPE_COLORS[type]?.[2] }}>
      {typeName(type)}
    </span>
  )
}

/**
 * The Leader Dex (Trainer tab): every Gym Leader, Elite Four member and Champion, region by region
 * — a shadow until you've beaten them; tap one for their card: what they say, your record, their TM.
 */
export default function LeaderDex() {
  const league = useLeague()
  const records = useLeaderDex()
  const starter = starterType()
  const [region, setRegion] = useState('kanto')
  const [open, setOpen] = useState(null) // the leader whose card is open (its list index)
  const list = leadersOf(region, league, records, starter)
  const { beaten, total } = leaderDexCount(league, records, starter)
  const shown = open === null ? null : list[open]

  return (
    <section className="leader-dex" aria-label="Leader Dex">
      <h2 className="trainer-stats__title">
        Leader Dex{' '}
        <small className="leader-dex__count">
          {beaten}/{total} beaten
        </small>
      </h2>
      <div className="leader-dex__regions" role="tablist">
        {Object.keys(LEAGUES).map((id) => {
          const all = leadersOf(id, league, records, starter)
          const done = all.filter((l) => l.beaten).length
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={region === id}
              className={`leader-dex__region${region === id ? ' is-on' : ''}${done === all.length ? ' is-done' : ''}`}
              onClick={() => {
                setRegion(id)
                setOpen(null)
              }}
            >
              {regionName(id)} <small>{done}/{all.length}</small>
            </button>
          )
        })}
      </div>
      <ul className="leader-dex__grid">
        {list.map((l, i) => {
          const art = leaderArt(region, l.leader.name)
          return (
            <li key={`${l.kind}-${l.index}`}>
              <button
                type="button"
                className={`leader-card${l.beaten ? ' is-beaten' : ''}${open === i ? ' is-open' : ''}`}
                onClick={() => setOpen(open === i ? null : i)}
                aria-label={`${titleOf(region, l.kind, l.leader)} ${l.leader.name}${l.beaten ? ', beaten' : ''}`}
              >
                <span className="leader-card__art">
                  <TrainerSprite cls={l.leader.look === 'f' ? 'acef' : 'ace'} art={art} size={64} />
                </span>
                <b>{l.leader.name}</b>
                <small>{titleOf(region, l.kind, l.leader)}</small>
                {l.beaten && (
                  <i className="leader-card__check" aria-hidden="true">
                    ✓
                  </i>
                )}
              </button>
            </li>
          )
        })}
      </ul>
      {shown && <LeaderCard entry={shown} region={region} />}
    </section>
  )
}

// (a Gym Leader's place in its region's 8, by its Badge — Unova's three brothers all give the Trio Badge)
const gymIndex = (region, leader) => gymsOf(region, starterType()).findIndex((g) => g.badge === leader.badge)

function LeaderCard({ entry, region }) {
  const { leader, kind, record, beaten } = entry
  const art = leaderArt(region, leader.name)
  const quote = leaderLine(leader.name, beaten ? 'lose' : 'hi', kind)
  const tm = kind === 'gym' ? tmOf(leader) : null
  return (
    <div className={`leader-detail${beaten ? ' is-beaten' : ''}`} aria-live="polite">
      <span className="leader-detail__art">
        <TrainerSprite cls={leader.look === 'f' ? 'acef' : 'ace'} art={art} size={130} />
      </span>
      <div className="leader-detail__text">
        <small>
          {titleOf(region, kind, leader)} · {regionName(region)}
        </small>
        <b>{leader.name}</b>
        <span className="leader-detail__tags">
          <TypeTag type={leader.type} />
          {leader.badge && (
            <span className="leader-detail__badge">
              {kind === 'gym' && badgeArt(region, gymIndex(region, leader)) && (
                <img src={badgeArt(region, gymIndex(region, leader))} alt="" width="18" height="18" />
              )}
              {leader.badge}
            </span>
          )}
        </span>
        {quote && <q>{quote.replace(/^"|"$/g, '')}</q>}
        <dl className="leader-detail__record">
          <div>
            <dt>First beaten</dt>
            <dd>{day(record?.first) ?? (beaten ? 'Before the Leader Dex' : 'Not yet')}</dd>
          </div>
          <div>
            <dt>Wins</dt>
            <dd>{record?.wins ?? (beaten ? '1+' : 0)}</dd>
          </div>
          <div>
            <dt>Rematch wins</dt>
            <dd>{record?.rematches ?? 0}</dd>
          </div>
          {tm && (
            <div>
              <dt>TM</dt>
              <dd>{beaten ? tm.name : '???'}</dd>
            </div>
          )}
          <div>
            <dt>Team</dt>
            <dd>{leader.team.length} Pokémon</dd>
          </div>
        </dl>
      </div>
    </div>
  )
}
