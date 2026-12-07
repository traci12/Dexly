import { useEffect, useMemo, useState } from 'react'

import { formatName, gameName, loadMachine, loadMove } from '../../lib/pokeapi.js'
import CategoryIcon from '../../components/CategoryIcon.jsx'
import { typeStyle } from '../../lib/types.js'

const SECTIONS = [
  { method: 'level-up', title: 'Level up' },
  { method: 'machine', title: 'TM / HM / TR' },
  { method: 'egg', title: 'Egg moves' },
  { method: 'tutor', title: 'Move tutor' },
]
const KNOWN = new Set(SECTIONS.map((s) => s.method))

const CATEGORY = { physical: 'Physical', special: 'Special', status: 'Status' }

// Remembered while browsing so the same game stays selected.
const memory = { game: null }

export default function Moves({ form }) {
  const { versionGroups, list } = form.moves
  const [game, setGame] = useState(
    versionGroups.includes(memory.game) ? memory.game : (versionGroups[0] ?? null),
  )

  const rows = useMemo(
    () =>
      list.flatMap(([name, entries]) =>
        entries
          .filter(([vg]) => vg === game)
          .map(([, method, level]) => ({ name, method, level })),
      ),
    [list, game],
  )

  const details = useMoveDetails(rows, game)

  if (!game) return <p className="dex-message">No move data in PokéAPI for this form.</p>

  const sections = [
    ...SECTIONS.map((s) => ({ ...s, rows: rows.filter((r) => r.method === s.method) })),
    { method: 'other', title: 'Other', rows: rows.filter((r) => !KNOWN.has(r.method)) },
  ].filter((s) => s.rows.length)

  return (
    <div className="moves">
      <label className="moves__game">
        <span>Game</span>
        <select
          value={game}
          onChange={(event) => {
            setGame(event.target.value)
            memory.game = event.target.value
          }}
        >
          {versionGroups.map((vg) => (
            <option key={vg} value={vg}>
              {gameName(vg)}
            </option>
          ))}
        </select>
      </label>

      {sections.map((section) => (
        <section key={section.method} className="moves__section">
          <h2 className="entry-section">
            {section.title} <span className="moves__count">{section.rows.length}</span>
          </h2>
          <ul className="move-list">
            {sortRows(section, details).map((row) => (
              <MoveRow key={`${row.method}-${row.name}-${row.level}`} row={row} detail={details[row.name]} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function sortRows(section, details) {
  const rows = [...section.rows]
  if (section.method === 'level-up') return rows.sort((a, b) => a.level - b.level || a.name.localeCompare(b.name))
  if (section.method === 'machine') {
    const tmKey = (row) => {
      const label = details[row.name]?.machine ?? ''
      const match = label.match(/^([A-Z]+)(\d+)$/)
      return match ? `${match[1]}${match[2].padStart(4, '0')}` : `~${row.name}`
    }
    return rows.sort((a, b) => tmKey(a).localeCompare(tmKey(b)))
  }
  return rows.sort((a, b) => a.name.localeCompare(b.name))
}

// Loads move details (and TM numbers for machine moves) a few at a time; each is saved locally.
function useMoveDetails(rows, game) {
  const [details, setDetails] = useState({})
  const key = rows.map((r) => `${r.name}:${r.method}`).join(',')

  useEffect(() => {
    let cancelled = false
    for (const row of rows) {
      loadMove(row.name)
        .then(async (move) => {
          let machine = null
          const machineUrl = row.method === 'machine' ? move.machines?.[game] : null
          if (machineUrl) machine = (await loadMachine(machineUrl)).label
          if (!cancelled) setDetails((prev) => ({ ...prev, [row.name]: { ...move, machine } }))
        })
        .catch(() => {})
    }
    return () => {
      cancelled = true
    }
    // `key` captures the rows; re-run when the game or the move list changes.
  }, [key, game]) // eslint-disable-line react-hooks/exhaustive-deps

  return details
}

function MoveRow({ row, detail }) {
  const lead =
    row.method === 'level-up'
      ? row.level === 0
        ? 'Evo'
        : `Lv ${row.level}`
      : row.method === 'machine'
        ? (detail?.machine ?? 'TM')
        : null

  const meta = detail
    ? [
        CATEGORY[detail.category] ?? null,
        detail.power ? `${detail.power} power` : null,
        detail.accuracy ? `${detail.accuracy}% acc` : null,
        detail.pp ? `${detail.pp} PP` : null,
      ]
        .filter(Boolean)
        .join(' · ')
    : null

  return (
    <li className="move-row">
      {lead && <span className="move-row__lead">{lead}</span>}
      <div className="move-row__main">
        <div className="move-row__top">
          <span className="move-row__name">{detail?.name ?? formatName(row.name)}</span>
          {detail?.type && (
            <span className="move-row__type" style={typeStyle(detail.type)}>
              {detail.type}
            </span>
          )}
          {detail?.category && <CategoryIcon category={detail.category} size={16} />}
        </div>
        {meta !== null ? (
          <span className="move-row__meta">{meta}</span>
        ) : (
          <span className="skeleton skeleton--meta" aria-label="Loading move details" />
        )}
      </div>
    </li>
  )
}
