import '@fontsource/lilita-one/latin-400.css'
import { useEffect, useRef, useState } from 'react'

import rotomPhone from '../../assets/icons/rotom-phone.webp'
import MovingGrid from '../../components/MovingGrid.jsx'
import RoamingRotom from '../../components/RoamingRotom.jsx'
import { navigate } from '../../hooks/useHashRoute.js'
import { getAudioContext } from '../../lib/audio.js'
import { loadDexList } from '../../lib/pokeapi.js'
import './Welcome.css'

const STEPS = ['Powering on', 'Starting display', 'Loading sound']
const TITLE = 'DEXLY'
// Each title letter's tilt and lift, for a bouncy hand-set look.
const LETTER_POSE = [
  { r: -7, y: 4 },
  { r: 4, y: -6 },
  { r: -3, y: 2 },
  { r: 6, y: -4 },
  { r: -5, y: 5 },
]

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

const clock = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M$/i, '')

// A short two-note "start" chime, synthesised (no audio file).
function playStartChime() {
  const ctx = getAudioContext()
  if (!ctx) return
  const now = ctx.currentTime
  ;[
    [1318.5, 0],
    [1975.5, 0.09],
  ].forEach(([freq, at]) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.0001, now + at)
    gain.gain.exponentialRampToValueAtTime(0.09, now + at + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + at + 0.2)
    osc.connect(gain).connect(ctx.destination)
    osc.start(now + at)
    osc.stop(now + at + 0.22)
  })
}

// Start screen, drawn as a smartphone (the Rotom Phone): it powers on (start-up steps, the
// last one really loads the species list), then shows a game-style title screen with a
// blinking GET STARTED. Tap anywhere (or press Enter) to start.
export default function Welcome() {
  const [phase, setPhase] = useState('logo') // logo | booting | title | starting
  const [done, setDone] = useState(0)
  const [dbLabel, setDbLabel] = useState('Loading Pokémon data')
  const [dbDone, setDbDone] = useState(false)
  const [time, setTime] = useState(clock)
  const skipped = useRef(false)
  const startButton = useRef(null)

  useEffect(() => {
    const timer = setInterval(() => setTime(clock()), 10_000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    let cancelled = false
    const reduced = prefersReducedMotion()
    const stop = () => cancelled || skipped.current
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, reduced ? 0 : ms))

    async function run() {
      await wait(700)
      if (stop()) return
      setPhase('booting')
      for (let i = 1; i <= STEPS.length; i++) {
        await wait(380)
        if (stop()) return
        setDone(i)
      }

      try {
        const [data] = await Promise.all([loadDexList(), wait(600)])
        if (cancelled) return
        setDbLabel(
          data.source === 'cache'
            ? `${data.items.length} Pokémon loaded from device`
            : `Saved ${data.items.length} Pokémon to device`,
        )
      } catch {
        if (cancelled) return
        setDbLabel('Offline, will load Pokémon later')
      }
      setDbDone(true)
      await wait(650)
      if (stop()) return
      setPhase('title')
    }

    run()
    return () => {
      cancelled = true
    }
  }, [])

  // Title screen: Enter / Space start the game, like pressing START.
  useEffect(() => {
    if (phase !== 'title') return undefined
    const onKey = (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        startButton.current?.click()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase])

  const start = () => {
    if (phase !== 'title') return
    playStartChime()
    setPhase('starting')
    setTimeout(() => navigate('/dex'), prefersReducedMotion() ? 0 : 520)
  }

  // Tap anywhere: skips the start-up while booting, starts the game on the title screen.
  const onScreenTap = () => {
    if (phase === 'title') start()
    else if (phase === 'logo' || phase === 'booting') {
      skipped.current = true
      setDone(STEPS.length)
      setPhase('title')
    }
  }

  const progress = (done + (dbDone ? 1 : 0)) / (STEPS.length + 1)
  const onTitle = phase === 'title' || phase === 'starting'

  return (
    <main className={`app welcome welcome--${phase}`}>
      <div className="phone">
        <span className="phone__key phone__key--power" aria-hidden="true" />
        <span className="phone__key phone__key--vol-up" aria-hidden="true" />
        <span className="phone__key phone__key--vol-down" aria-hidden="true" />

        <div className="phone__screen has-grid" onClick={onScreenTap} role="presentation">
          <MovingGrid />

          {/* Status bar */}
          <div className="phone__status" aria-hidden="true">
            <span className="phone__time">{time}</span>
            <span className="phone__island" />
            <span className="phone__icons">
              <svg viewBox="0 0 18 12" width="18" height="12">
                <rect x="0" y="8" width="3" height="4" rx="1" />
                <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
                <rect x="10" y="3" width="3" height="9" rx="1" />
                <rect x="15" y="0" width="3" height="12" rx="1" />
              </svg>
              <svg viewBox="0 0 16 12" width="16" height="12">
                <path d="M8 11.5 5.6 9a3.4 3.4 0 0 1 4.8 0z" />
                <path d="M3.4 6.8a6.5 6.5 0 0 1 9.2 0l-1.4 1.4a4.5 4.5 0 0 0-6.4 0z" />
                <path d="M1.2 4.6a9.6 9.6 0 0 1 13.6 0l-1.4 1.4a7.6 7.6 0 0 0-10.8 0z" />
              </svg>
              <span className="phone__battery">
                <span />
              </span>
            </span>
          </div>

          {/* Powering on */}
          <div className="boot" aria-live="polite" aria-hidden={onTitle}>
            <span className="boot__logo" aria-hidden="true">
              <img src={rotomPhone} alt="" width="64" height="64" draggable="false" />
            </span>
            <span className="boot__bar" aria-hidden="true">
              <span style={{ transform: `scaleX(${progress})` }} />
            </span>
            <ul className="boot__steps">
              {STEPS.map((step, i) => (
                <li key={step} className={i < done ? 'is-done' : i === done && phase === 'booting' ? 'is-active' : ''}>
                  <span className="boot__dot" aria-hidden="true" />
                  {step}
                </li>
              ))}
              <li className={dbDone ? 'is-done' : done === STEPS.length ? 'is-active' : ''}>
                <span className="boot__dot" aria-hidden="true" />
                {dbLabel}
              </li>
            </ul>
          </div>

          {/* Title screen */}
          {onTitle && (
            <>
              <RoamingRotom avoidBottom={120} />
              <div className="title-screen">
                <h1 className="game-title" aria-label="Dexly">
                  <svg className="game-title__bolt" viewBox="0 0 120 200" aria-hidden="true">
                    <path d="M70 4 22 112h36L40 196l62-122H62L84 4z" />
                  </svg>
                  <span className="game-title__word" aria-hidden="true">
                    {[...TITLE].map((letter, i) => (
                      <span
                        key={letter + i}
                        className="game-title__letter"
                        data-l={letter}
                        style={{ '--i': i, '--r': `${LETTER_POSE[i].r}deg`, '--y': `${LETTER_POSE[i].y}px` }}
                      >
                        <span className="game-title__fill">{letter}</span>
                      </span>
                    ))}
                  </span>
                  <span className="game-title__ribbon">Rotom Edition</span>
                </h1>

                <button
                  ref={startButton}
                  type="button"
                  className="press-start"
                  onClick={(event) => {
                    event.stopPropagation()
                    start()
                  }}
                >
                  <span className="press-start__arrow" aria-hidden="true">
                    ▶
                  </span>
                  Get started
                  <span className="press-start__arrow press-start__arrow--end" aria-hidden="true">
                    ◀
                  </span>
                </button>

                <p className="title-screen__foot">© 2026 Dexly · Data from PokéAPI</p>
              </div>
            </>
          )}

          <span className="phone__flash" aria-hidden="true" />
          <span className="phone__home" aria-hidden="true" />
        </div>
      </div>
    </main>
  )
}
