import { useCallback, useEffect, useRef, useState } from 'react'

import AppTabBar from '../../components/AppTabBar.jsx'
import Icon from '../../components/Icon.jsx'
import MovingGrid from '../../components/MovingGrid.jsx'
import RegionIcon from '../../components/RegionIcon.jsx'
import useTypewriter from '../../hooks/useTypewriter.js'
import { describeGift, quizPrize } from '../../lib/bag.js'
import { buzzPhone } from '../../lib/buzz.js'
import { playCry } from '../../lib/cry.js'
import { canListen, listenOnce, matchAnswer } from '../../lib/listen.js'
import { artworkUrl, formatName, loadDexList, SPRITES } from '../../lib/pokeapi.js'
import { readPref, writePref } from '../../lib/prefs.js'
import { sfxFlash, sfxStart, sfxZap } from '../../lib/sfx.js'
import '../Dex/Dex.css'
import './WhosThat.css'

// Kept while the app is open: the generation filter and the score.
const memory = { gen: null, right: 0, total: 0, streak: 0, recent: [] }

const shuffle = (list) => {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

const nameOf = (item) => formatName(item.name)

// A new round: a Pokémon not seen recently, plus 3 other names from the same pool.
function newRound(items, gen) {
  const pool = gen === null ? items : items.filter((item) => item.gen === gen)
  const fresh = pool.filter((item) => !memory.recent.includes(item.id))
  const answer = (fresh.length ? fresh : pool)[Math.floor(Math.random() * (fresh.length || pool.length))]
  memory.recent = [answer.id, ...memory.recent].slice(0, 30)
  const others = shuffle(pool.filter((item) => item.id !== answer.id)).slice(0, 3)
  return { answer, options: shuffle([answer, ...others]), picked: null, state: 'asking', key: Date.now() }
}

/**
 * "Who's That Pokémon?": a silhouette on a spotlight stage, Rotom asks (out loud), you pick one
 * of four names or say it into the microphone. Then the Pokémon is revealed with its cry. Score,
 * streak and best streak; the generation chips choose the pool for the next round.
 */
export default function WhosThat() {
  const [list, setList] = useState({ status: 'loading' })
  const [gen, setGen] = useState(memory.gen)
  const [round, setRound] = useState(null)
  const [loaded, setLoaded] = useState(false) // silhouette picture ready
  const [score, setScore] = useState({ right: memory.right, total: memory.total, streak: memory.streak })
  const [best, setBest] = useState(() => readPref('quizBest', 0))
  const [line, setLine] = useState('')
  const [listening, setListening] = useState(false)
  const stopListening = useRef(null)
  const host = useTypewriter(line, { speed: 28, delay: 120 })

  useEffect(() => {
    let alive = true
    loadDexList()
      .then((data) => {
        if (!alive) return
        setList({ status: 'ready', ...data })
        setRound(newRound(data.items, memory.gen))
      })
      .catch((error) => alive && setList({ status: 'error', message: error.message }))
    return () => {
      alive = false
      stopListening.current?.()
    }
  }, [])

  const next = useCallback(
    (nextGen = gen) => {
      if (list.status !== 'ready') return
      stopListening.current?.()
      setLoaded(false)
      setLine('')
      setRound(newRound(list.items, nextGen))
    },
    [list, gen],
  )

  // When the silhouette is ready, Rotom asks.
  const onPictureLoad = () => {
    setLoaded(true)
    if (round?.state === 'asking') {
      sfxZap(0.7)
      setLine('Who’s that Pokémon? Bzzt!')
    }
  }

  const answer = (option, heard = null) => {
    if (!round || round.state !== 'asking' || !loaded) return
    stopListening.current?.()
    const right = option.id === round.answer.id
    const name = nameOf(round.answer)
    setRound({ ...round, picked: option.id, state: right ? 'right' : 'wrong' })
    const updated = {
      right: score.right + (right ? 1 : 0),
      total: score.total + 1,
      streak: right ? score.streak + 1 : 0,
    }
    Object.assign(memory, updated)
    setScore(updated)
    if (updated.streak > best) {
      setBest(updated.streak)
      writePref('quizBest', updated.streak)
    }
    if (right) sfxStart()
    else {
      sfxFlash()
      buzzPhone([60])
    }
    playCry(round.answer.id)
    const said = heard ? `I heard “${heard}”. ` : ''
    const praise = updated.streak >= 3 ? ` That’s ${updated.streak} in a row! Zzt-zzt!` : ''
    // now and then a prize for a right answer (always on every 5th in a row)
    const prize = right ? quizPrize(updated.streak) : null
    const prizeLine = prize ? ` Here’s a prize: ${describeGift(prize)}!` : ''
    setTimeout(
      () => setLine(right ? `${said}Bzzt! Correct! It’s ${name}!${praise}${prizeLine}` : `${said}Zzt… nope! It’s ${name}!`),
      900,
    )
  }

  const listen = () => {
    if (!round || round.state !== 'asking' || listening) return
    setListening(true)
    setLine('')
    stopListening.current = listenOnce({
      onResult: (heard) => {
        const match = matchAnswer(heard, round.options.map(nameOf))
        if (match) answer(round.options.find((o) => nameOf(o) === match), heard[0])
        else setLine(`Bzzt? I heard “${heard[0]}”. Say one of the names, or tap it!`)
      },
      onError: (code) =>
        setLine(
          code === 'not-allowed' || code === 'service-not-allowed'
            ? 'Zzt… the microphone is blocked. Allow it in your browser settings, or tap an answer!'
            : code === 'no-speech'
              ? 'Bzzt? I didn’t hear anything. Try again!'
              : 'Zzt… I can’t listen right now. Tap an answer instead!',
        ),
      onEnd: () => setListening(false),
    })
  }

  const chooseGen = (id) => {
    setGen(id)
    memory.gen = id
    next(id)
  }

  const revealed = round && round.state !== 'asking'
  const accuracy = score.total ? Math.round((score.right / score.total) * 100) : 0

  return (
    <div className="app quiz-app">
      <header className="quiz-bar">
        <h1 className="quiz-bar__title">Who’s That Pokémon?</h1>
        <div className="quiz-score" aria-live="polite">
          <span>
            ✓ <b>{score.right}</b>/{score.total}
            {score.total > 0 && <small> {accuracy}%</small>}
          </span>
          <span className={score.streak >= 3 ? 'is-hot' : ''}>
            🔥 <b>{score.streak}</b>
          </span>
          <span>
            Best <b>{best}</b>
          </span>
        </div>
        {list.status === 'ready' && (
          <div className="gen-filter quiz-gens" role="group" aria-label="Region">
            <button type="button" className="gen-chip" aria-pressed={gen === null} onClick={() => chooseGen(null)}>
              <RegionIcon region="all" size={44} />
              <span className="gen-chip__name">All</span>
              <span className="gen-chip__region">{list.items?.length ?? 0}</span>
            </button>
            {list.generations.map((g) => {
              const region = g.id === 8.5 ? 'Hisui' : g.region
              return (
                <button
                  key={g.id}
                  type="button"
                  className="gen-chip"
                  aria-pressed={gen === g.id}
                  onClick={() => chooseGen(g.id)}
                  title={`Generation ${g.label}${region ? ` · ${region}` : ''}`}
                >
                  <RegionIcon region={region?.toLowerCase()} size={44} />
                  <span className="gen-chip__name">{region ?? `Gen ${g.label}`}</span>
                  <span className="gen-chip__region">{(list.items ?? []).filter((i) => i.gen === g.id).length}</span>
                </button>
              )
            })}
          </div>
        )}
      </header>

      <main className="quiz-body">
        {list.status === 'error' && (
          <div className="dex-message">
            <p className="dex-message__title">Couldn’t load the Pokédex</p>
            <p>{list.message}</p>
          </div>
        )}

        {round && (
          <>
            {/* Spotlight stage with the silhouette */}
            <div className={`quiz-stage has-grid is-${round.state}${loaded ? ' is-loaded' : ''}`}>
              <MovingGrid />
              <span className="quiz-stage__rays" aria-hidden="true" />
              <div className="quiz-host">
                <img
                  className="quiz-host__rotom"
                  src={`${SPRITES}/other/showdown/479.gif`}
                  alt=""
                  crossOrigin="anonymous"
                  draggable="false"
                />
                {line && (
                  <p className="quiz-host__bubble" aria-live="polite" onClick={host.skip}>
                    {host.shown}
                  </p>
                )}
              </div>
              <img
                key={round.key}
                className="quiz-stage__mon"
                src={artworkUrl(round.answer.id)}
                alt={revealed ? nameOf(round.answer) : 'A mystery Pokémon'}
                crossOrigin="anonymous"
                draggable="false"
                onLoad={onPictureLoad}
                onError={onPictureLoad}
              />
              {!loaded && <span className="spinner spinner--light quiz-stage__spinner" aria-hidden="true" />}
              {revealed && (
                <span className={`quiz-stage__name is-${round.state}`}>{nameOf(round.answer)}</span>
              )}
            </div>

            {/* Answers */}
            <div className="quiz-options" role="group" aria-label="Answers">
              {round.options.map((option) => {
                const state =
                  !revealed ? '' : option.id === round.answer.id ? 'is-right' : option.id === round.picked ? 'is-wrong' : 'is-out'
                return (
                  <button
                    key={option.id}
                    type="button"
                    className={`quiz-option ${state}`}
                    disabled={revealed || !loaded}
                    onClick={() => answer(option)}
                  >
                    {nameOf(option)}
                  </button>
                )
              })}
            </div>

            {/* Hint, microphone, next */}
            <div className="quiz-controls">
              <button
                type="button"
                className="quiz-control"
                onClick={() => playCry(round.answer.id)}
                disabled={!loaded}
                aria-label="Hear its cry (hint)"
              >
                <Icon name="sound" size={20} />
                Cry
              </button>
              {canListen && (
                <button
                  type="button"
                  className={`quiz-control quiz-control--mic${listening ? ' is-listening' : ''}`}
                  onClick={listen}
                  disabled={revealed || !loaded || listening}
                  aria-label="Say the answer"
                >
                  <Icon name="mic" size={20} />
                  {listening ? 'Listening…' : 'Say it'}
                </button>
              )}
              <button
                type="button"
                className={`quiz-control quiz-control--next${revealed ? ' is-ready' : ''}`}
                onClick={() => next()}
                disabled={!loaded}
              >
                {revealed ? 'Next' : 'Skip'} <span aria-hidden="true">▶</span>
              </button>
            </div>
          </>
        )}
      </main>

      <AppTabBar active="quiz" />
    </div>
  )
}
