import { REGIONS } from '../lib/adventure.js'
import {
  badgeCount,
  ELITE_COUNT,
  GYM_COUNT,
  leagueOf,
  leagueOpen,
  leaderOf,
  nextGym,
  progressOf,
  titleOf,
} from '../lib/league.js'
import { TYPE_COLORS } from '../lib/moveFx.js'
import BadgeIcon from './BadgeIcon.jsx'
import TrainerSprite from './TrainerSprite.jsx'
import './LeaguePanel.css'

const typeName = (type) => type[0].toUpperCase() + type.slice(1)
const day = (iso) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

// The Adventure's Gym & League panel for the region you're in: your Badges, the next Gym to take
// on (in order), then — with all 8 — the Elite Four and the Champion, one after another.
export default function LeaguePanel({ region, league, disabled, onChallenge }) {
  const data = leagueOf(region)
  const regionName = REGIONS.find((r) => r.id === region)?.name ?? region
  if (!data)
    return (
      <section className="league league--none" aria-label="Gyms">
        <b>No Gyms in {regionName}</b>
        <small>The Pokémon League doesn’t exist yet in these ancient lands. Bzzt!</small>
      </section>
    )
  const progress = progressOf(league, region)
  const count = badgeCount(league, region)
  const gym = nextGym(league, region)
  const open = leagueOpen(league, region)
  const step = progress.elite
  const next = step >= ELITE_COUNT ? { kind: 'champion', index: 0 } : { kind: 'elite', index: step }
  const nextLeader = leaderOf(region, next.kind, next.index)
  const gymLeader = gym === null ? null : data.gyms[gym]
  const badgeWord = data.trials ? 'Z-Crystals' : 'Badges'

  return (
    <section className="league" aria-label={`${regionName} Gyms and Pokémon League`}>
      <header className="league__head">
        <b>
          {regionName} {data.trials ? 'Island Trials' : 'Gyms'}
        </b>
        <span className="league__count">
          {count}/{GYM_COUNT} {badgeWord}
        </span>
      </header>
      <ul className="league__badges">
        {data.gyms.map((g, i) => (
          <li
            key={g.badge}
            className={`league__badge${progress.badges[i] ? ' is-earned' : ''}${i === gym ? ' is-next' : ''}`}
          >
            <BadgeIcon
              type={g.type}
              index={i}
              crystal={data.trials}
              earned={Boolean(progress.badges[i])}
              size={34}
              title={`${g.badge}${progress.badges[i] ? ` — earned ${progress.badges[i]}` : ''}`}
            />
          </li>
        ))}
      </ul>

      {gymLeader && (
        <div className="league__next">
          <TrainerSprite cls={gymLeader.look === 'f' ? 'acef' : 'ace'} size={52} />
          <span className="league__who">
            <small>
              {titleOf(region, 'gym')} · {gym + 1} of {GYM_COUNT}
            </small>
            <b>{gymLeader.name}</b>
            <span
              className="league__type"
              style={{ background: TYPE_COLORS[gymLeader.type]?.[0], borderColor: TYPE_COLORS[gymLeader.type]?.[2] }}
            >
              {typeName(gymLeader.type)}
            </span>
            <small>Win the {gymLeader.badge}</small>
          </span>
          <button
            type="button"
            className="league__go"
            disabled={disabled}
            onClick={() => onChallenge('gym', gym)}
            data-sfx="off"
          >
            Challenge!
          </button>
        </div>
      )}

      <div className={`league__next league__next--league${open ? '' : ' is-locked'}`}>
        <span className="league__crown" aria-hidden="true">
          {progress.champion ? '👑' : open ? '🏟' : '🔒'}
        </span>
        <span className="league__who">
          <small>
            Pokémon League
            {progress.champion ? ` · Champion since ${day(progress.champion)}` : ''}
          </small>
          {open ? (
            <>
              <b>
                {next.kind === 'champion'
                  ? `Champion ${nextLeader.name}`
                  : `${titleOf(region, 'elite')}: ${nextLeader.name}`}
              </b>
              <span className="league__steps" aria-label={`Battle ${step + 1} of ${ELITE_COUNT + 1}`}>
                {Array.from({ length: ELITE_COUNT + 1 }, (_, i) => (
                  <i key={i} className={i < step ? 'is-done' : i === step ? 'is-now' : ''} />
                ))}
              </span>
              <small>One after another — lose and you start over.</small>
            </>
          ) : (
            <>
              <b>Elite Four & Champion</b>
              <small>
                Collect all {GYM_COUNT} {badgeWord} to enter.
              </small>
            </>
          )}
        </span>
        {open && (
          <button
            type="button"
            className="league__go"
            disabled={disabled}
            onClick={() => onChallenge(next.kind, next.index)}
            data-sfx="off"
          >
            {step === 0 ? 'Enter!' : 'Next!'}
          </button>
        )}
      </div>
    </section>
  )
}
