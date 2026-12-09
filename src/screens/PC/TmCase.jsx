import { useEffect, useState } from 'react'

import usePartnerMoves from '../../hooks/usePartnerMoves.js'
import { useLeague } from '../../lib/league.js'
import { loadMoves } from '../../lib/moves.js'
import { TYPE_COLORS } from '../../lib/moveFx.js'
import { partnerName, setPartnerMoves, starterType } from '../../lib/partner.js'
import { teachableMoves } from '../../lib/pokeapi.js'
import { sfxLearn } from '../../lib/sfx.js'
import { tmsOf } from '../../lib/tms.js'
import { typeStyle } from '../../lib/types.js'
import CategoryIcon from '../../components/CategoryIcon.jsx'

/** A TM disc, in its move's type colors. */
function TmDisc({ type, size = 30 }) {
  const [main, light, dark] = TYPE_COLORS[type] ?? TYPE_COLORS.normal
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="tm-disc">
      <circle cx="16" cy="16" r="14.5" fill={main} stroke={dark} strokeWidth="2" />
      <circle cx="16" cy="16" r="9" fill="none" stroke={light} strokeOpacity="0.55" strokeWidth="1.5" />
      <path d="M7 10 A11 11 0 0 1 16 5" fill="none" stroke="#fff" strokeOpacity="0.8" strokeWidth="2" strokeLinecap="round" />
      <circle cx="16" cy="16" r="3.4" fill="#fff" stroke={dark} strokeWidth="1.5" />
    </svg>
  )
}

/**
 * The TM Case (your partner's PC page): the TMs your Gym Badges earned you (lib/tms.js). Pick one
 * to teach it to your partner — if it can learn it; with 4 moves, choose one to forget. TMs never
 * run out.
 */
export default function TmCase({ partner, bare = false }) {
  const league = useLeague()
  const tms = tmsOf(league, starterType())
  const known = usePartnerMoves(partner)
  const [details, setDetails] = useState({}) // move id → its details
  // what your partner can learn (a Set) — for the Pokémon it was loaded for; null while loading
  const [learnable, setLearnable] = useState({ shape: null, set: null })
  const [picked, setPicked] = useState(null) // the TM you're looking at (a move id)
  const [note, setNote] = useState(null)
  const shape = partner?.form ?? partner?.id
  const teachable = learnable.shape === shape ? learnable.set : null
  const tmKey = tms.map((t) => t.move).join(',')

  useEffect(() => {
    if (!tmKey) return undefined
    let alive = true
    loadMoves(tmKey.split(','))
      .then((list) => alive && setDetails(Object.fromEntries(list.map((m) => [m.id, m]))))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [tmKey])

  useEffect(() => {
    if (!shape) return undefined
    let alive = true
    teachableMoves(shape)
      .then((set) => alive && setLearnable({ shape, set }))
      .catch(() => alive && setLearnable({ shape, set: new Set() }))
    return () => {
      alive = false
    }
  }, [shape])

  if (!partner) return null
  const name = partnerName(partner)
  const knownIds = (known ?? []).map((m) => m.id)
  const tm = tms.find((t) => t.move === picked)
  const move = tm ? details[tm.move] : null
  const canLearn = (id) => teachable?.has(id)

  const teach = (forget = null) => {
    if (!tm || !known) return
    const next = forget ? knownIds.map((id) => (id === forget ? tm.move : id)) : [...knownIds, tm.move]
    setPartnerMoves(next)
    sfxLearn()
    const forgot = forget ? known.find((m) => m.id === forget)?.name : null
    setNote(`${forgot ? `1, 2 and… poof! ${name} forgot ${forgot} and… ` : ''}${name} learned ${move?.name ?? tm.name}!`)
    setPicked(null)
  }

  return (
    <div className="tm-case">
      {!bare && (
        <span className="partner-moves__title">
          TM Case <small>{tms.length}</small>
        </span>
      )}
      {tms.length === 0 ? (
        <p className="tm-case__empty">Win Gym Badges in the Adventure: each Gym Leader gives you their TM. TMs never run out.</p>
      ) : (
        <ul className={`tm-case__list${tms.length >= 10 ? ' is-scroll' : ''}`}>
          {tms.map((t) => {
            const d = details[t.move]
            const knows = knownIds.includes(t.move)
            const ok = canLearn(t.move)
            return (
              <li key={t.move}>
                <button
                  type="button"
                  className={`tm-chip${picked === t.move ? ' is-picked' : ''}${knows ? ' is-known' : ''}${teachable && !ok ? ' is-no' : ''}`}
                  onClick={() => {
                    setNote(null)
                    setPicked(picked === t.move ? null : t.move)
                  }}
                  title={`From ${t.from}`}
                >
                  <TmDisc type={d?.type ?? t.type} />
                  <span>
                    <b>{d?.name ?? t.name}</b>
                    <small>{knows ? '✓ Knows it' : !teachable ? '…' : ok ? 'Can learn' : 'Can’t learn'}</small>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {tm && (
        <div className="tm-case__teach" aria-live="polite">
          <div className="tm-case__move" style={move ? typeStyle(move.type) : undefined}>
            <b>{move?.name ?? tm.name}</b>
            {move && (
              <span>
                <CategoryIcon category={move.category} size={13} />{' '}
                {move.category === 'status' ? 'Status' : `Pow ${move.power}`} · {move.type} · from {tm.from}
              </span>
            )}
          </div>
          {knownIds.includes(tm.move) ? (
            <p>{name} already knows it.</p>
          ) : !teachable || !known ? (
            <p>Checking…</p>
          ) : !canLearn(tm.move) ? (
            <p>{name} can’t learn {move?.name ?? tm.name}.</p>
          ) : !move ? (
            <p>This move can’t be used in Dexly battles yet.</p>
          ) : knownIds.length < 4 ? (
            <button type="button" className="tm-case__go" onClick={() => teach()}>
              Teach {name} {move.name}
            </button>
          ) : (
            <>
              <p>{name} already knows 4 moves. Forget one for {move.name}?</p>
              <div className="tm-case__forget">
                {known.map((m) => (
                  <button key={m.id} type="button" style={typeStyle(m.type)} onClick={() => teach(m.id)}>
                    Forget {m.name}
                  </button>
                ))}
              </div>
            </>
          )}
          <button type="button" className="tm-case__cancel" onClick={() => setPicked(null)}>
            Close
          </button>
        </div>
      )}
      {note && <p className="tm-case__note">{note}</p>}
    </div>
  )
}
