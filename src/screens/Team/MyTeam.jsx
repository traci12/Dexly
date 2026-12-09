import { useEffect, useMemo, useRef, useState } from 'react'

import AppTabBar from '../../components/AppTabBar.jsx'
import Icon from '../../components/Icon.jsx'
import useBox from '../../hooks/useBox.js'
import usePartner from '../../hooks/usePartner.js'
import useTeam from '../../hooks/useTeam.js'
import useTypewriter from '../../hooks/useTypewriter.js'
import { ITEMS, itemSprite } from '../../lib/bag.js'
import { queueCry } from '../../lib/cry.js'
import { loadDexStats, savedDexStats } from '../../lib/dexStats.js'
import { ALL_TYPES, loadDexList, SPRITES } from '../../lib/pokeapi.js'
import { partnerName } from '../../lib/partner.js'
import { addToTeam, memberOwned, moveInTeam, ownedMember, removeFromTeam, TEAM_MAX } from '../../lib/team.js'
import { analyzeTeam, loadTypeChart, suggestMembers } from '../../lib/teamAnalysis.js'
import { battleTypes, coverageOf, gimmicksOf, weaknessesOf } from '../../lib/teamGimmicks.js'
import { typeStyle } from '../../lib/types.js'
import PCTabs from '../PC/PCTabs.jsx'
import '../Dex/Dex.css'
import '../PC/PartnerPC.css'
import './MyTeam.css'

const cap = (word) => word.charAt(0).toUpperCase() + word.slice(1)
const list = (words) =>
  words.length <= 1 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`
const art = (p) => `${SPRITES}/other/official-artwork/${p.shiny ? 'shiny/' : ''}${p.form ?? p.id}.png`

// What Rotom says about the team.
function rotomLine(team, analysis, idea) {
  const pick = idea ? idea.item.label : null
  if (team.length === 0)
    return pick
      ? `Bzzt! Your team is empty! Add the Pokémon you’ve caught, or start with my pick from your PC: ${pick}! Zzt!`
      : 'Bzzt! Your team is empty! Catch Pokémon in the Adventure, then add them here! Zzt!'
  const parts = []
  const weak = analysis.danger.slice(0, 2).map((d) => cap(d.type))
  parts.push(weak.length ? `Zzt… your team is weak to ${list(weak)}!` : 'Bzzt! No big weak spots, nice!')
  if (analysis.missing.length)
    parts.push(
      `It can’t hit ${analysis.missing.length} type${analysis.missing.length > 1 ? 's' : ''} super effectively yet.`,
    )
  else parts.push('It hits every type super effectively!')
  if (team.length >= TEAM_MAX) parts.push('Your team is full! Remove one to make room. Bzzt!')
  else if (!idea) parts.push('Catch more Pokémon in the Adventure — I only suggest ones you own! Bzzt!')
  else if (idea) {
    const why = []
    if (idea.resists.length) why.push(`resists ${list(idea.resists.slice(0, 2).map(cap))}`)
    if (idea.adds.length) why.push(`hits ${list(idea.adds.slice(0, 2).map(cap))}`)
    parts.push(`Try ${pick}${why.length ? `: it ${why.join(' and ')}` : ''}! Bzzt!`)
  }
  return parts.join(' ')
}

/**
 * My Team: up to 6 of the Pokémon you own (your partner and your PC Box). Each slot shows its
 * level, held items and what they let it do (Mega Evolve, Gigantamax / Dynamax, a Z-Move,
 * Terastallize, Strong / Agile Style); tap one for its weaknesses and attack coverage in each form.
 * Below: the team's weaknesses and coverage — with its held items' forms and types, or without —
 * and Rotom's suggestion from the Pokémon you own.
 */
export default function MyTeam() {
  const team = useTeam()
  const partner = usePartner()
  const box = useBox()
  const [dex, setDex] = useState({ status: 'loading' })
  const [dexStats, setDexStats] = useState(savedDexStats)
  const [chart, setChart] = useState(null)
  const [ideaIndex, setIdeaIndex] = useState(0)
  const [picking, setPicking] = useState(false)
  const [selected, setSelected] = useState(null) // a member's key
  const [withItems, setWithItems] = useState(true) // the team's types with its held items' forms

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

  // the Pokémon you own, and the team's members as they are now (a released one drops out)
  const owned = useMemo(() => [partner, ...box].filter(Boolean), [partner, box])
  // (worked out on every render: levels, items and forms of the Pokémon you own change)
  const members = team
    .map((member) => {
      const p = memberOwned(member)
      if (!p || !dexStats) return null
      const types = dexStats.types[p.form ?? p.id] ?? dexStats.types[p.id] ?? member.types
      const gimmicks = gimmicksOf(p, dexStats)
      // with its held items: as its (first) Mega form, Terastallized, with its Z / Max Move types
      const strong = battleTypes(types, gimmicks, { mega: gimmicks.megas.length ? 0 : null, tera: true })
      return { member, p, types, gimmicks, strong }
    })
    .filter(Boolean)
  useEffect(() => {
    // a released Pokémon leaves the team
    for (const member of team) if (dexStats && !memberOwned(member)) removeFromTeam(member.key)
  }, [team, owned, dexStats])

  const forAnalysis = members.map(({ member, types, strong }) =>
    withItems
      ? { key: member.key, id: member.id, types: strong.defense, attackTypes: strong.attack }
      : { key: member.key, id: member.id, types },
  )
  const analysis = chart ? analyzeTeam(chart, forAnalysis) : null
  // Rotom suggests only Pokémon you own (that aren't in the team yet)
  const candidates = useMemo(
    () =>
      owned
        .filter((p) => !team.some((m) => m.uid === p.uid))
        .map((p) => ({ id: p.form ?? p.id, name: String(p.uid), label: partnerName(p), p })),
    [owned, team],
  )
  const ideas =
    chart && analysis && dexStats
      ? suggestMembers(chart, forAnalysis, analysis, candidates, dexStats, 8, { minTotal: 0 }).filter(
          (idea, i, all) => all.findIndex((other) => other.item.p.uid === idea.item.p.uid) === i,
        )
      : []
  const teamKey = team.map((m) => m.key).join(',')
  const [ideaFor, setIdeaFor] = useState(teamKey)
  // A changed team starts again from Rotom's best idea.
  const index = ideaFor === teamKey ? ideaIndex : 0
  const idea = ideas.length ? ideas[index % ideas.length] : null
  const line = analysis && dex.status === 'ready' ? rotomLine(members, analysis, idea) : ''
  const rotom = useTypewriter(line, { speed: 26 })

  const anotherIdea = () => {
    setIdeaFor(teamKey)
    setIdeaIndex(index + 1)
  }

  const slots = Array.from({ length: TEAM_MAX }, (_, i) => members[i] ?? null)
  const drag = useTeamDrag(moveInTeam)
  const chosen = members.find((m) => m.member.key === selected) ?? null

  return (
    <div className="app team-app">
      <header className="quiz-bar">
        <h1 className="quiz-bar__title">PC</h1>
      </header>

      <main className="quiz-body team-body">
        <PCTabs active="team" />
        <h2 className="team-title">
          My Team{' '}
          <span className="team-count">
            {members.length}/{TEAM_MAX}
          </span>
        </h2>
        {/* Rotom's take */}
        <div className="rotom-tip">
          <img src={`${SPRITES}/other/showdown/479.gif`} alt="" crossOrigin="anonymous" draggable="false" />
          <p className="rotom-tip__bubble" aria-live="polite" onClick={rotom.skip}>
            <span className="rotom-tip__name">Rotom</span>
            {line ? rotom.shown : 'Bzzt… loading my type data…'}
          </p>
        </div>

        {/* The six slots */}
        <ul className={`team-slots${drag.state ? ' is-dragging' : ''}`} ref={drag.listRef}>
          {slots.map((entry, i) =>
            entry ? (
              <li
                key={entry.member.key}
                data-key={entry.member.key}
                className={`team-slot${selected === entry.member.key ? ' is-selected' : ''}${drag.state?.key === entry.member.key ? ' is-dragged' : ''}${drag.state && drag.state.over === entry.member.key && drag.state.key !== entry.member.key ? ' is-drop' : ''}`}
                style={drag.state?.key === entry.member.key ? { translate: `${drag.state.dx}px ${drag.state.dy}px` } : undefined}
                onPointerDown={(event) => drag.down(event, entry.member.key)}
              >
                {members.length > 1 && (
                  <span className="team-slot__grip" aria-hidden="true" title="Drag to move">
                    ⠿
                  </span>
                )}
                <span className="team-slot__order">{i + 1}</span>
                <button
                  type="button"
                  className="team-slot__link"
                  onClick={() => {
                    if (drag.justDropped()) return
                    setSelected((key) => (key === entry.member.key ? null : entry.member.key))
                    queueCry(entry.p.form ?? entry.p.id)
                  }}
                  aria-pressed={selected === entry.member.key}
                >
                  <img src={art(entry.p)} alt="" crossOrigin="anonymous" draggable="false" />
                  <span className="team-slot__name">
                    {partnerName(entry.p)}
                    {entry.p.shiny ? ' ✨' : ''}
                  </span>
                  <span className="team-slot__lv">Lv. {entry.p.level}</span>
                  <span className="team-slot__types">
                    {entry.types.map((t) => (
                      <span key={t} className="dex-card__type" style={typeStyle(t)}>
                        {t}
                      </span>
                    ))}
                  </span>
                  {entry.gimmicks.items.length > 0 && (
                    <span className="team-slot__held">
                      {entry.gimmicks.items.map((item) => (
                        <img
                          key={item.id}
                          src={itemSprite(item.id)}
                          alt={item.name}
                          title={item.name}
                          width="20"
                          height="20"
                        />
                      ))}
                    </span>
                  )}
                  <GimmickChips gimmicks={entry.gimmicks} />
                </button>
                <button
                  type="button"
                  className="team-slot__remove"
                  aria-label={`Remove ${partnerName(entry.p)}`}
                  onClick={() => removeFromTeam(entry.member.key)}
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
                  disabled={!dexStats || candidates.length === 0}
                >
                  <Icon name="plus" size={22} />
                  {candidates.length ? 'Add' : 'Catch more'}
                </button>
              </li>
            ),
          )}
        </ul>

        {members.length > 1 && (
          <p className="team-hint">Hold a Pokémon (or its ⠿) and drag it to change the order — No. 1 leads in battle.</p>
        )}

        {/* The selected member: its held items, forms, weaknesses and coverage */}
        {chosen && chart && <MemberDetail entry={chosen} chart={chart} onClose={() => setSelected(null)} />}

        {/* Rotom's suggestion: one of the Pokémon you own */}
        {idea && members.length < TEAM_MAX && (
          <section className="team-idea">
            <h2 className="entry-section">Rotom suggests from your PC</h2>
            <div className="team-idea__card">
              <img src={art(idea.item.p)} alt="" crossOrigin="anonymous" className="team-idea__art" />
              <div className="team-idea__info">
                <span className="rotom-pick__num">Lv. {idea.item.p.level}</span>
                <span className="team-idea__name">{idea.item.label}</span>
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
                onClick={() => addToTeam(ownedMember(idea.item.p, dexStats))}
              >
                Add to team
              </button>
              <button type="button" className="rotom-pick__again" onClick={anotherIdea}>
                Another idea
              </button>
            </div>
          </section>
        )}

        {/* Where the team is weak */}
        {analysis && members.length > 0 && (
          <>
            <label className="team-option team-items-toggle">
              <input type="checkbox" checked={withItems} onChange={(event) => setWithItems(event.target.checked)} />
              <span>With held items (Mega forms, Tera Types, Z-Moves, Max Moves)</span>
            </label>
            <section className="team-section">
              <h2 className="entry-section">
                Team weaknesses <span className="entry-section__hint">members weak · resist</span>
              </h2>
              <ul className="team-defense">
                {ALL_TYPES.map((type) => {
                  const { weak, resist } = analysis.defense[type]
                  const danger = weak > resist && weak >= 1
                  return (
                    <li
                      key={type}
                      className={`team-defense__type${danger ? ' is-danger' : ''}${weak === 0 && resist > 0 ? ' is-safe' : ''}`}
                    >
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
          </>
        )}

        {/* What the team hits super effectively */}
        {analysis && members.length > 0 && (
          <section className="team-section">
            <h2 className="entry-section">
              Attack coverage{' '}
              <span className="entry-section__hint">{analysis.covered.length}/18 types hit ×2 by the team’s types</span>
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

      <AppTabBar active="pc" />
      {picking && dexStats && (
        <TeamPicker
          candidates={candidates}
          dexStats={dexStats}
          full={members.length >= TEAM_MAX}
          onClose={() => setPicking(false)}
        />
      )}
    </div>
  )
}

// What its held items let it do: Mega, G-Max / Dynamax, Z, Tera, Style
function GimmickChips({ gimmicks }) {
  const chips = [
    ...gimmicks.megas.map((m) => ['mega', m.label]),
    gimmicks.gmax && ['gmax', gimmicks.gmax.kind === 'Dynamax' ? 'Dynamax' : 'G-Max'],
    gimmicks.z && ['z', `Z · ${cap(gimmicks.z.type)}`],
    gimmicks.tera && ['tera', `Tera · ${cap(gimmicks.tera)}`],
    gimmicks.style && ['style', 'Strong / Agile'],
  ].filter(Boolean)
  if (!chips.length) return null
  return (
    <span className="team-chips">
      {chips.map(([kind, label]) => (
        <span key={label} className={`team-chip is-${kind}`}>
          {label}
        </span>
      ))}
    </span>
  )
}

const TypeList = ({ types, empty = '—' }) =>
  types.length ? (
    <span className="team-slot__types team-detail__types">
      {types.map((t) => (
        <span key={t} className="dex-card__type" style={typeStyle(t)}>
          {t}
        </span>
      ))}
    </span>
  ) : (
    <span className="team-detail__none">{empty}</span>
  )

// A member's details: level, held items, what they do, and its weaknesses and coverage in each form
function MemberDetail({ entry, chart, onClose }) {
  const { p, types, gimmicks } = entry
  const [mega, setMega] = useState(null)
  const [tera, setTera] = useState(false)
  const shape = battleTypes(types, gimmicks, { mega, tera })
  const weak = weaknessesOf(chart, shape.defense)
  const cover = coverageOf(chart, shape.attack)
  const name = partnerName(p)
  return (
    <section className="team-detail" aria-label={`${name}’s details`}>
      <div className="team-detail__head">
        <img src={art(p)} alt="" crossOrigin="anonymous" />
        <div>
          <b className="team-detail__name">
            {name}
            {p.shiny ? ' ✨' : ''}
          </b>
          <span className="team-detail__lv">
            Lv. {p.level}
            {p.nickname ? ` · ${p.species}` : ''}
          </span>
        </div>
        <button type="button" className="team-detail__close" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>

      <h3 className="team-detail__title">Held items</h3>
      {gimmicks.items.length ? (
        <ul className="team-detail__items">
          {gimmicks.items.map((item) => (
            <li key={item.id}>
              <img src={itemSprite(item.id)} alt="" width="26" height="26" />
              {item.name}
            </li>
          ))}
        </ul>
      ) : (
        <p className="team-detail__none">Nothing — give it items in the PC Box.</p>
      )}
      <GimmickChips gimmicks={gimmicks} />
      <ul className="team-detail__notes">
        {gimmicks.gmax && (
          <li>
            {gimmicks.gmax.kind}: its moves become Max Moves
            {gimmicks.gmax.move ? ` (${gimmicks.gmax.move}, ${cap(gimmicks.gmax.type)})` : ''}
          </li>
        )}
        {gimmicks.z && (
          <li>
            Z-Move: {gimmicks.z.name} ({cap(gimmicks.z.type)})
          </li>
        )}
        {gimmicks.tera && (
          <li>
            Terastallize:{' '}
            {gimmicks.tera === 'stellar'
              ? 'Stellar (keeps its types, boosts every move)'
              : `${cap(gimmicks.tera)} type`}
          </li>
        )}
        {gimmicks.style && <li>Strong Style ×1.5 or Agile Style (two moves in a row)</li>}
      </ul>

      {/* its forms: as it is, Mega X / Y, Terastallized */}
      {(gimmicks.megas.length > 0 || (gimmicks.tera && gimmicks.tera !== 'stellar')) && (
        <div className="team-detail__forms" role="group" aria-label="Form">
          <button type="button" className="gen-chip" aria-pressed={mega === null} onClick={() => setMega(null)}>
            Base
          </button>
          {gimmicks.megas.map((m, i) => (
            <button key={m.id} type="button" className="gen-chip" aria-pressed={mega === i} onClick={() => setMega(i)}>
              {m.label}
            </button>
          ))}
          {gimmicks.tera && gimmicks.tera !== 'stellar' && (
            <button type="button" className="gen-chip" aria-pressed={tera} onClick={() => setTera((on) => !on)}>
              Tera {cap(gimmicks.tera)}
            </button>
          )}
        </div>
      )}
      <dl className="team-detail__facts">
        <div>
          <dt>Types</dt>
          <dd>
            <TypeList types={shape.defense} />
          </dd>
        </div>
        <div>
          <dt>Weak ×4</dt>
          <dd>
            <TypeList types={weak.x4} />
          </dd>
        </div>
        <div>
          <dt>Weak ×2</dt>
          <dd>
            <TypeList types={weak.x2} />
          </dd>
        </div>
        <div>
          <dt>Resists</dt>
          <dd>
            <TypeList types={[...weak.quarter, ...weak.half]} />
          </dd>
        </div>
        <div>
          <dt>Immune</dt>
          <dd>
            <TypeList types={weak.immune} />
          </dd>
        </div>
        <div>
          <dt>Attacks with</dt>
          <dd>
            <TypeList types={shape.attack} />
          </dd>
        </div>
        <div>
          <dt>Hits ×2 ({cover.length}/18)</dt>
          <dd>
            <TypeList types={cover} />
          </dd>
        </div>
      </dl>
      <a className="rotom-pick__again team-detail__dex" href={`#/dex/${p.id}`} onClick={() => queueCry(p.form ?? p.id)}>
        View in Pokédex
      </a>
    </section>
  )
}

// Quick add: the Pokémon you own (partner and PC Box) that aren't in the team yet
function TeamPicker({ candidates, dexStats, full, onClose }) {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const results = candidates.filter(
    ({ p }) => !q || partnerName(p).toLowerCase().includes(q) || p.species.toLowerCase().includes(q),
  )

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label="Add a Pokémon" onClick={onClose}>
      <div className="sheet__panel team-picker" onClick={(event) => event.stopPropagation()}>
        <span className="sheet__grabber" aria-hidden="true" />
        <div className="sheet__head">
          <h2 className="sheet__title">Add from your PC</h2>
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
            placeholder="Search your Pokémon"
            aria-label="Search your Pokémon"
            autoComplete="off"
            spellCheck="false"
          />
        </label>
        {results.length === 0 && <p className="team-detail__none">No Pokémon to add — catch more in the Adventure!</p>}
        <ul className="team-picker__list">
          {results.map(({ p }) => {
            const types = dexStats.types[p.form ?? p.id] ?? dexStats.types[p.id] ?? []
            return (
              <li key={p.uid}>
                <button
                  type="button"
                  className="team-picker__row"
                  disabled={full}
                  onClick={() => {
                    addToTeam(ownedMember(p, dexStats))
                    onClose()
                  }}
                >
                  <img
                    src={`${SPRITES}/${p.shiny ? 'shiny/' : ''}${p.form ?? p.id}.png`}
                    alt=""
                    loading="lazy"
                    crossOrigin="anonymous"
                  />
                  <span className="team-picker__num">Lv. {p.level}</span>
                  <span className="team-picker__name">
                    {partnerName(p)}
                    {p.shiny ? ' ✨' : ''}
                  </span>
                  <span className="team-slot__types">
                    {types.map((t) => (
                      <span key={t} className="dex-card__type" style={typeStyle(t)}>
                        {t}
                      </span>
                    ))}
                  </span>
                  {p.held && (
                    <span className="team-picker__held">
                      {[p.held].flat().map((id) => (
                        <img key={id} src={itemSprite(id)} alt={ITEMS[id]?.name ?? id} width="18" height="18" />
                      ))}
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}

/**
 * Drag a team slot onto another to move it there. Touch: hold it a moment (or grab its ⠿ right
 * away) then drag; a quick swipe still scrolls the page. Mouse: just drag. `onMove(fromKey, toKey)`.
 */
function useTeamDrag(onMove) {
  const [state, setState] = useState(null) // { key, dx, dy, over } while dragging
  const listRef = useRef(null)
  const live = useRef(null) // the drag (or a press that may become one), for the window listeners
  const dropped = useRef(false)

  const start = () => {
    const d = live.current
    if (!d || d.started) return
    d.started = true
    try {
      navigator.vibrate?.(15)
    } catch {
      // (no vibration)
    }
    setState({ key: d.key, dx: 0, dy: 0, over: d.key })
  }
  const end = (commit) => {
    const d = live.current
    live.current = null
    clearTimeout(d?.timer)
    if (d?.started) {
      dropped.current = true
      setTimeout(() => (dropped.current = false), 0)
      if (commit && d.over && d.over !== d.key) onMove(d.key, d.over)
    }
    setState(null)
  }

  useEffect(() => {
    const move = (event) => {
      const d = live.current
      if (!d || event.pointerId !== d.id) return
      const dx = event.clientX - d.x0
      const dy = event.clientY - d.y0
      if (!d.started) {
        const far = Math.hypot(dx, dy)
        if (d.mouse && far > 6) start()
        else if (!d.mouse && far > 10) end(false) // (a swipe: let the page scroll)
        if (!d.started) return
      }
      const under = document
        .elementsFromPoint(event.clientX, event.clientY)
        .map((el) => el.closest?.('[data-key]'))
        .find((el) => el && el.dataset.key !== d.key)
      d.over = under?.dataset.key ?? d.key
      setState({ key: d.key, dx, dy, over: d.over })
    }
    const up = (event) => live.current && event.pointerId === live.current.id && end(true)
    const cancel = (event) => live.current && event.pointerId === live.current.id && end(false)
    // while dragging, a finger on the screen moves the Pokémon, not the page
    const touch = (event) => live.current?.started && event.preventDefault()
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('touchmove', touch, { passive: false })
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('touchmove', touch)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const down = (event, key) => {
    if (event.button !== 0 || event.target.closest('.team-slot__remove')) return
    const mouse = event.pointerType === 'mouse'
    const grip = Boolean(event.target.closest('.team-slot__grip'))
    live.current = { key, id: event.pointerId, x0: event.clientX, y0: event.clientY, mouse: mouse || grip, started: false, over: key }
    if (grip) start()
    else if (!mouse) live.current.timer = setTimeout(start, 350) // (touch: hold it a moment)
  }

  return { state, listRef, down, justDropped: () => dropped.current }
}
