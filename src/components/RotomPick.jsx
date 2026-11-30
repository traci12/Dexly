import { useEffect, useRef, useState } from 'react'

import useTypewriter from '../hooks/useTypewriter.js'
import { navigate } from '../hooks/useHashRoute.js'
import { queueCry } from '../lib/cry.js'
import { artworkUrl, formatNumber, loadPokemon, SPRITES } from '../lib/pokeapi.js'
import { rotomComment, SCANNING } from '../lib/rotomTalk.js'
import { sfxZap } from '../lib/sfx.js'
import { typeStyle } from '../lib/types.js'
import './RotomPick.css'

// Resolves with the Pokémon's basics as soon as they arrive (the full entry keeps loading and
// is saved in the background).
function loadBasics(id) {
  return new Promise((resolve, reject) => {
    let settled = false
    const done = (data) => {
      if (!settled) {
        settled = true
        resolve(data)
      }
    }
    loadPokemon(id, { onPartial: done }).then(done, (error) => {
      if (!settled) reject(error)
    })
  })
}

/**
 * "Ask Rotom" in the Pokédex app: Rotom pops up, scans the Pokédex and recommends a Pokémon
 * (from `pool`, e.g. the current search / generation), with its picture and a comment about it
 * typed out in a dialogue box. "Show me!" opens it, "Another!" asks again, ✕ / tapping outside
 * closes.
 */
export default function RotomPick({ pool, onClose }) {
  const [pick, setPick] = useState(null) // { round, item, data, line } | { round, item, error, line }
  const [round, setRound] = useState(0)
  const lastId = useRef(null)

  // Pick a Pokémon and load what Rotom needs to talk about it.
  useEffect(() => {
    if (pool.length === 0) return undefined
    let alive = true
    const choices = pool.length > 1 ? pool.filter((p) => p.id !== lastId.current) : pool
    const item = choices[Math.floor(Math.random() * choices.length)]
    lastId.current = item.id
    sfxZap(0.8)
    const minWait = new Promise((resolve) => setTimeout(resolve, 900)) // let it "scan" a moment
    Promise.all([loadBasics(item.id), minWait])
      .then(([data]) => alive && setPick({ round, item, data, line: rotomComment(data) }))
      .catch(
        () =>
          alive &&
          setPick({ round, item, error: true, line: 'Bzzt… no signal! I can’t reach the Pokédex right now. Zzt.' }),
      )
    return () => {
      alive = false
    }
  }, [pool, round])

  const ready = pick?.round === round
  const { shown, done, skip } = useTypewriter(ready ? pick.line : SCANNING)

  const another = () => setRound((n) => n + 1)
  const open = () => {
    if (!pick?.data) return
    queueCry(pick.item.id)
    navigate(`/dex/${pick.item.id}`)
  }

  const form = pick?.data?.forms?.[0]
  return (
    <div className="rotom-pick" role="dialog" aria-modal="true" aria-label="Rotom recommends a Pokémon" onClick={onClose}>
      <div
        className="rotom-pick__panel"
        onClick={(event) => {
          event.stopPropagation()
          if (!done) skip()
        }}
      >
        <img
          className="rotom-pick__rotom"
          src={`${SPRITES}/other/showdown/479.gif`}
          alt=""
          crossOrigin="anonymous"
          draggable="false"
        />
        <button type="button" className="rotom-pick__close" aria-label="Close" onClick={onClose}>
          ✕
        </button>

        <div className={`rotom-pick__mon${ready && pick.data ? ' is-shown' : ''}`}>
          {ready && pick.data ? (
            <>
              <span className="rotom-pick__art">
                <img
                  key={pick.item.id}
                  src={form?.art?.male?.[0] ?? artworkUrl(pick.item.id)}
                  alt={pick.data.name}
                  crossOrigin="anonymous"
                  onError={(event) => {
                    event.currentTarget.src = artworkUrl(pick.item.id)
                  }}
                />
              </span>
              <span className="rotom-pick__info">
                <span className="rotom-pick__num">{formatNumber(pick.item.id)}</span>
                <span className="rotom-pick__name">{pick.data.name}</span>
                <span className="rotom-pick__types">
                  {(form?.types ?? []).map((type) => (
                    <span key={type} className="type-badge" style={typeStyle(type)}>
                      {type}
                    </span>
                  ))}
                </span>
              </span>
            </>
          ) : (
            <span className="rotom-pick__scan" aria-hidden="true">
              <span />
            </span>
          )}
        </div>

        <div className="rotom-pick__box">
          <span className="rotom-pick__tag">Rotom</span>
          <p className="rotom-pick__text" aria-live="polite">
            {shown}
          </p>
          {ready && done && (
            <div className="rotom-pick__actions">
              {pick.data && (
                <button type="button" className="rotom-pick__go" onClick={open}>
                  Show me!
                </button>
              )}
              <button type="button" className="rotom-pick__again" onClick={another}>
                Another!
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
