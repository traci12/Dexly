import { useEffect, useMemo, useState } from 'react'

import AppTabBar from '../../components/AppTabBar.jsx'
import Icon from '../../components/Icon.jsx'
import RotomPick from '../../components/RotomPick.jsx'
import { navigate } from '../../hooks/useHashRoute.js'
import useTeam from '../../hooks/useTeam.js'
import useTeamOptions from '../../hooks/useTeamOptions.js'
import useTypewriter from '../../hooks/useTypewriter.js'
import { queueCry } from '../../lib/cry.js'
import { loadDexStats, savedDexStats } from '../../lib/dexStats.js'
import { ALL_TYPES, artworkUrl, formatName, formatNumber, loadDexList, spriteUrl, SPRITES } from '../../lib/pokeapi.js'
import { addToTeam, allowedInTeam, memberKey, removeFromTeam, setTeamOption, TEAM_MAX } from '../../lib/team.js'
import { analyzeTeam, loadTypeChart, suggestMembers } from '../../lib/teamAnalysis.js'
import { typeStyle } from '../../lib/types.js'
import '../Dex/Dex.css'
import './MyTeam.css'

const cap = (word) => word.charAt(0).toUpperCase() + word.slice(1)
const list = (words) =>
  words.length <= 1 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`

const memberFrom = (item, types) => ({
  key: memberKey(item.id, null),
  id: item.id,
  form: null,
  name: formatName(item.name),
  types,
  art: artworkUrl(item.id),
})

// What Rotom says about the team.
function rotomLine(team, analysis, idea) {
  const pick = idea ? formatName(idea.item.name) : null
  if (team.length === 0)
    return pick
      ? `Bzzt! Your team is empty! Add Pokémon from the Pokédex, or start with my pick: ${pick}! Zzt!`
      : 'Bzzt! Your team is empty! Add Pokémon from the Pokédex! Zzt!'
  const parts = []
  const weak = analysis.danger.slice(0, 2).map((d) => cap(d.type))
  parts.push(weak.length ? `Zzt… your team is weak to ${list(weak)}!` : 'Bzzt! No big weak spots, nice!')
  if (analysis.missing.length)
    parts.push(`It can’t hit ${analysis.missing.length} type${analysis.missing.length > 1 ? 's' : ''} super effectively yet.`)
  else parts.push('It hits every type super effectively!')
  if (team.length >= TEAM_MAX) parts.push('Your team is full! Remove one to make room. Bzzt!')
  else if (idea) {
    const why = []
    if (idea.resists.length) why.push(`resists ${list(idea.resists.slice(0, 2).map(cap))}`)
    if (idea.adds.length) why.push(`hits ${list(idea.adds.slice(0, 2).map(cap))}`)
    parts.push(`Try ${pick}${why.length ? `: it ${why.join(' and ')}` : ''}! Bzzt!`)
  }
  return parts.join(' ')
}

/**
 * My Team: up to 6 Pokémon, what types the team's own types hit super effectively (coverage),
 * where it's weak (per attacking type: members weak vs resisting), and Rotom's suggestion for a
 * Pokémon to fill the gaps. Add from a Pokémon's page or from the empty slots here.
 */
export default function MyTeam() {
  const team = useTeam()
  const options = useTeamOptions()
  const [dex, setDex] = useState({ status: 'loading' })
  const [dexStats, setDexStats] = useState(savedDexStats)
  const [chart, setChart] = useState(null)
  const [ideaIndex, setIdeaIndex] = useState(0)
  const [picking, setPicking] = useState(false)
  const [asking, setAsking] = useState(false)

  useEffect(() => {
    let alive = true
    loadDexList()
      .then((data) => alive && setDex({ status: 'ready', ...data }))
      .catch((error) => alive && setDex({ status: 'error', message: error.message }))
    loadDexStats()
      .then((data) => alive && setDexStats(data))
      .catch(() => {})
    loadTypeChart()
      .then((data) => alive && setChart(data))
      .catch((error) => alive && setDex((d) => (d.status === 'ready' ? { ...d, chartError: error.message } : d)))
    return () => {
      alive = false
    }
  }, [])

  const analysis = useMemo(() => (chart ? analyzeTeam(chart, team) : null), [chart, team])
  const ideas = useMemo(
    () =>
      chart && analysis && dexStats && dex.status === 'ready'
        ? suggestMembers(
            chart,
            team,
            analysis,
            // legendary / mythical Pokémon only when allowed
            dex.items.filter((item) => allowedInTeam(item.id, dexStats, options)),
            dexStats,
          )
        : [],
    [chart, analysis, dexStats, dex, team, options],
  )
  const teamKey = `${team.map((m) => m.key).join(',')}|${options.legendary}|${options.mythical}`
  const [ideaFor, setIdeaFor] = useState(teamKey)
  // A changed team starts again from Rotom's best idea.
  const index = ideaFor === teamKey ? ideaIndex : 0
  const idea = ideas.length ? ideas[index % ideas.length] : null
  const line = analysis && dex.status === 'ready' ? rotomLine(team, analysis, idea) : ''
  const rotom = useTypewriter(line, { speed: 26 })

  const anotherIdea = () => {
    setIdeaFor(teamKey)
    setIdeaIndex(index + 1)
  }

  const slots = Array.from({ length: TEAM_MAX }, (_, i) => team[i] ?? null)
  const memberHref = (m) => (m.form ? `#/dex/${m.id}/${encodeURIComponent(m.form)}` : `#/dex/${m.id}`)

  return (
    <div className="app team-app">
      <header className="quiz-bar">
        <h1 className="quiz-bar__title">
          My Team <span className="team-count">{team.length}/{TEAM_MAX}</span>
        </h1>
        {/* Legendary and mythical Pokémon are left out unless switched on */}
        <div className="team-options" role="group" aria-label="Allow in team">
          <label className="team-option">
            <input
              type="checkbox"
              checked={options.legendary}
              onChange={(event) => setTeamOption('legendary', event.target.checked)}
            />
            <span>Include legendaries</span>
          </label>
          <label className="team-option">
            <input
              type="checkbox"
              checked={options.mythical}
              onChange={(event) => setTeamOption('mythical', event.target.checked)}
            />
            <span>Include mythicals</span>
          </label>
        </div>
      </header>

      <main className="quiz-body team-body">
        {/* Rotom's take */}
        <div className="rotom-tip">
          <img src={`${SPRITES}/other/showdown/479.gif`} alt="" crossOrigin="anonymous" draggable="false" />
          <p className="rotom-tip__bubble" aria-live="polite" onClick={rotom.skip}>
            <span className="rotom-tip__name">Rotom</span>
            {line ? rotom.shown : 'Bzzt… loading my type data…'}
          </p>
        </div>

        {/* The six slots */}
        <ul className="team-slots">
          {slots.map((member, i) =>
            member ? (
              <li key={member.key} className="team-slot">
                <a className="team-slot__link" href={memberHref(member)} onClick={() => queueCry(member.id)}>
                  <img
                    src={member.art ?? artworkUrl(member.id)}
                    alt=""
                    crossOrigin="anonymous"
                    onError={(event) => {
                      if (!event.currentTarget.src.endsWith(`/${member.id}.png`)) event.currentTarget.src = artworkUrl(member.id)
                    }}
                  />
                  <span className="team-slot__name">{member.name}</span>
                  <span className="team-slot__types">
                    {member.types.map((t) => (
                      <span key={t} className="dex-card__type" style={typeStyle(t)}>
                        {t}
                      </span>
                    ))}
                  </span>
                </a>
                <button
                  type="button"
                  className="team-slot__remove"
                  aria-label={`Remove ${member.name}`}
                  onClick={() => removeFromTeam(member.key)}
                >
                  ✕
                </button>
              </li>
            ) : (
              <li key={`empty-${i}`} className="team-slot is-empty">
                <button
                  type="button"
                  className="team-slot__add"
                  onClick={() => setPicking(true)}
                  disabled={dex.status !== 'ready' || !dexStats}
                >
                  <Icon name="plus" size={22} />
                  Add
                </button>
              </li>
            ),
          )}
        </ul>

        {/* Rotom's suggestion */}
        {idea && team.length < TEAM_MAX && (
          <section className="team-idea">
            <h2 className="entry-section">Rotom suggests</h2>
            <div className="team-idea__card">
              <img src={artworkUrl(idea.item.id)} alt="" crossOrigin="anonymous" className="team-idea__art" />
              <div className="team-idea__info">
                <span className="rotom-pick__num">{formatNumber(idea.item.id)}</span>
                <span className="team-idea__name">{formatName(idea.item.name)}</span>
                <span className="team-slot__types">
                  {idea.types.map((t) => (
                    <span key={t} className="dex-card__type" style={typeStyle(t)}>
                      {t}
                    </span>
                  ))}
                </span>
                <ul className="team-idea__why">
                  {idea.resists.length > 0 && <li>Resists {list(idea.resists.slice(0, 3).map(cap))}</li>}
                  {idea.adds.length > 0 && <li>Hits {list(idea.adds.slice(0, 3).map(cap))} ×2</li>}
                  <li>Base stat total {idea.total}</li>
                </ul>
              </div>
            </div>
            <div className="team-idea__actions">
              <button
                type="button"
                className="rotom-pick__go"
                onClick={() => addToTeam(memberFrom(idea.item, idea.types))}
              >
                Add to team
              </button>
              <button type="button" className="rotom-pick__again" onClick={anotherIdea}>
                Another idea
              </button>
              <button
                type="button"
                className="rotom-pick__again"
                onClick={() => {
                  queueCry(idea.item.id)
                  navigate(`/dex/${idea.item.id}`)
                }}
              >
                View
              </button>
            </div>
          </section>
        )}

        {/* Where the team is weak */}
        {analysis && team.length > 0 && (
          <section className="team-section">
            <h2 className="entry-section">
              Team weaknesses <span className="entry-section__hint">members weak · resist</span>
            </h2>
            <ul className="team-defense">
              {ALL_TYPES.map((type) => {
                const { weak, resist } = analysis.defense[type]
                const danger = weak > resist && weak >= 1
                return (
                  <li key={type} className={`team-defense__type${danger ? ' is-danger' : ''}${weak === 0 && resist > 0 ? ' is-safe' : ''}`}>
                    <span className="team-defense__name" style={typeStyle(type)}>
                      {type}
                    </span>
                    <span className="team-defense__counts">
                      <b className={weak ? 'is-weak' : ''}>{weak}</b>
                      <span aria-hidden="true">·</span>
                      <b className={resist ? 'is-resist' : ''}>{resist}</b>
                    </span>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        {/* What the team hits super effectively */}
        {analysis && team.length > 0 && (
          <section className="team-section">
            <h2 className="entry-section">
              Attack coverage{' '}
              <span className="entry-section__hint">
                {analysis.covered.length}/18 types hit ×2 by the team’s types
              </span>
            </h2>
            <ul className="matchup-list">
              {ALL_TYPES.map((type) => {
                const covered = analysis.covered.includes(type)
                return (
                  <li
                    key={type}
                    className={`matchup matchup--small team-cover${covered ? '' : ' is-missing'}`}
                    style={covered ? typeStyle(type) : undefined}
                  >
                    {covered && '✓ '}
                    {type}
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        {dex.chartError && (
          <div className="dex-message">
            <p className="dex-message__title">Couldn’t load type data</p>
            <p>{dex.chartError}</p>
          </div>
        )}
      </main>

      <AppTabBar active="team" onAskRotom={() => setAsking(true)} askOpen={asking} askDisabled={dex.status !== 'ready'} />
      {asking && dex.status === 'ready' && <RotomPick pool={dex.items} onClose={() => setAsking(false)} />}
      {picking && dex.status === 'ready' && dexStats && (
        <TeamPicker
          items={dex.items.filter((item) => allowedInTeam(item.id, dexStats, options))}
          dexStats={dexStats}
          team={team}
          onClose={() => setPicking(false)}
        />
      )}
    </div>
  )
}

// Quick add: search the Pokédex and tap to add (the original form).
function TeamPicker({ items, dexStats, team, onClose }) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase().replace(/^#/, '')
  const inTeam = new Set(team.map((m) => m.id))
  const results = items
    .filter((item) =>
      !q ? true : /^\d+$/.test(q) ? String(item.id).startsWith(String(Number(q))) : item.name.includes(q.replace(/\s+/g, '-')),
    )
    .slice(0, 40)

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label="Add a Pokémon" onClick={onClose}>
      <div className="sheet__panel team-picker" onClick={(event) => event.stopPropagation()}>
        <span className="sheet__grabber" aria-hidden="true" />
        <div className="sheet__head">
          <h2 className="sheet__title">Add to team</h2>
          <button type="button" className="sheet__done" onClick={onClose}>
            Done
          </button>
        </div>
        <label className="search team-picker__search">
          <Icon name="search" size={20} />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name or number"
            aria-label="Search by name or number"
            autoComplete="off"
            spellCheck="false"
          />
        </label>
        <ul className="team-picker__list">
          {results.map((item) => {
            const types = dexStats.types[item.id] ?? []
            const added = inTeam.has(item.id)
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className="team-picker__row"
                  disabled={added || team.length >= TEAM_MAX}
                  onClick={() => {
                    addToTeam(memberFrom(item, types))
                    onClose()
                  }}
                >
                  <img src={spriteUrl(item.id)} alt="" loading="lazy" crossOrigin="anonymous" />
                  <span className="team-picker__num">{formatNumber(item.id)}</span>
                  <span className="team-picker__name">{formatName(item.name)}</span>
                  <span className="team-slot__types">
                    {types.map((t) => (
                      <span key={t} className="dex-card__type" style={typeStyle(t)}>
                        {t}
                      </span>
                    ))}
                  </span>
                  {added && <span className="team-picker__added">In team</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
