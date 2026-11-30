import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import Button from '../../components/Button.jsx'
import MovingGrid from '../../components/MovingGrid.jsx'
import RoamingRotom from '../../components/RoamingRotom.jsx'
import { navigate } from '../../hooks/useHashRoute.js'
import { loadDexList } from '../../lib/pokeapi.js'
import './Welcome.css'

const STEPS = ['Powering on', 'Starting display', 'Loading sound']

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Opening sequence: logo appears → start-up steps tick off (the last one really loads the
// species list from local storage or PokéAPI) → the welcome panel slides up.
export default function Welcome() {
  const [phase, setPhase] = useState('logo') // logo | booting | open
  const [done, setDone] = useState(0)
  const [dbLabel, setDbLabel] = useState('Loading Pokémon data')
  const [dbDone, setDbDone] = useState(false)
  const [sheetHeight, setSheetHeight] = useState(0)
  const skipped = useRef(false)
  const sheetRef = useRef(null)

  // The panel overlays the bottom of the screen; measure it so the logo can move up out of its way.
  useLayoutEffect(() => {
    const measure = () => setSheetHeight(sheetRef.current?.offsetHeight ?? 0)
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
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
      setPhase('open')
    }

    run()
    return () => {
      cancelled = true
    }
  }, [])

  // Tap anywhere on the red area to skip the animation.
  const skip = () => {
    if (phase === 'open') return
    skipped.current = true
    setDone(STEPS.length)
    setPhase('open')
  }

  const progress = (done + (dbDone ? 1 : 0)) / (STEPS.length + 1)

  return (
    <main className={`app welcome welcome--${phase}`} style={{ '--sheet-h': `${sheetHeight}px` }}>
      <div className="welcome__hero has-grid" onClick={skip} role="presentation">
        <MovingGrid />
        <span className="welcome__ring welcome__ring--lg" aria-hidden="true" />
        <span className="welcome__ring welcome__ring--sm" aria-hidden="true" />

        <div className="welcome__brand">
          <span className="welcome__logo" aria-hidden="true">
            D<span className="welcome__logo-dot" />
          </span>
          <span className="welcome__wordmark">Dexly</span>
        </div>

        <div className="boot" aria-live="polite">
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
      </div>

      {/* Rotom zipping around the screen, like it lives in the Rotom Phone */}
      <RoamingRotom avoidBottom={phase === 'open' ? sheetHeight : 0} />

      <div className="welcome__sheet" ref={sheetRef} aria-hidden={phase !== 'open'}>
        <h1 className="welcome__title">Welcome to Dexly</h1>
        <p className="welcome__text">
          Browse every Pokémon by generation, with types, stats and cries. Everything you open is
          saved on your device.
        </p>
        <Button onClick={() => navigate('/dex')} tabIndex={phase === 'open' ? 0 : -1}>
          Get started
        </Button>
      </div>
    </main>
  )
}
