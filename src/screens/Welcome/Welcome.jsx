import { useEffect, useRef, useState } from 'react'

import rotomPhone from '../../assets/icons/rotom-phone.webp'
import DancingRotom from '../../components/DancingRotom.jsx'
import DexlyLogo from '../../components/DexlyLogo.jsx'
import MovingGrid from '../../components/MovingGrid.jsx'
import RoamingRotom from '../../components/RoamingRotom.jsx'
import { navigate } from '../../hooks/useHashRoute.js'
import { loadDexList } from '../../lib/pokeapi.js'
import { sfxStart } from '../../lib/sfx.js'
import { checkForUpdate, waitForUpdate } from '../../lib/update.js'
import './Welcome.css'

const STEPS = ['Powering on', 'Starting display', 'Checking for updates']
const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Start screen (inside the phone frame, see PhoneShell): it powers on (start-up steps, the
// last one really loads the species list), then shows a game-style title screen with a
// blinking GET STARTED. Tap anywhere (or press Enter) to start. While Rotom is talking, a tap
// only closes its dialogue.
export default function Welcome() {
  const [phase, setPhase] = useState('logo') // logo | booting | title | starting
  const [done, setDone] = useState(0)
  const [dbLabel, setDbLabel] = useState('Loading Pokémon data')
  const [updateLabel, setUpdateLabel] = useState(null)
  const [dbDone, setDbDone] = useState(false)
  const [talking, setTalking] = useState(false)
  const skipped = useRef(false)
  const startButton = useRef(null)

  useEffect(() => {
    let cancelled = false
    const reduced = prefersReducedMotion()
    const stop = () => cancelled || skipped.current
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, reduced ? 0 : ms))

    async function run() {
      await wait(700)
      if (stop()) return
      setPhase('booting')
      for (let i = 1; i < STEPS.length; i++) {
        await wait(380)
        if (stop()) return
        setDone(i)
      }

      // Really ask for a newer version of the app (Rotom announces it if there is one).
      const [found] = await Promise.all([
        checkForUpdate().then((ready) => ready || waitForUpdate(1500)),
        wait(380),
      ])
      if (stop()) return
      setUpdateLabel(found ? 'Update found! Rotom is fetching it' : 'Dexly is up to date')
      setDone(STEPS.length)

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
    if (phase !== 'title' || talking) return undefined
    const onKey = (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        startButton.current?.click()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [phase, talking])

  const start = () => {
    if (phase !== 'title' || talking) return
    sfxStart()
    setPhase('starting')
    setTimeout(() => navigate('/dex'), prefersReducedMotion() ? 0 : 520)
  }

  // Tap anywhere: skips the start-up while booting, starts the game on the title screen.
  const onScreenTap = () => {
    if (talking) return // the tap closes Rotom's dialogue instead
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
    <main className={`welcome has-grid welcome--${phase}`} onClick={onScreenTap} role="presentation">
      <MovingGrid />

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
              {i === STEPS.length - 1 && updateLabel ? updateLabel : step}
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
          <RoamingRotom floorRef={startButton} onTalkingChange={setTalking} />
          <div className="title-screen">
            <DexlyLogo size="lg" heading />

            <div className="title-screen__play">
              <button
                ref={startButton}
                type="button"
                className="press-start"
                data-sfx="off"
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
              {/* A random Rotom form dancing under GET STARTED (a new one each visit) */}
              <DancingRotom />
            </div>

            <p className="title-screen__foot">© 2026 Dexly · Data from PokéAPI</p>
          </div>
        </>
      )}

      <span className="welcome__flash" aria-hidden="true" />
    </main>
  )
}
