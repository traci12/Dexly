import '@fontsource-variable/jetbrains-mono'
import { useEffect, useRef, useState } from 'react'

import Button from '../../components/Button.jsx'
import { navigate } from '../../hooks/useHashRoute.js'
import { loadDexList } from '../../lib/pokeapi.js'
import './Welcome.css'

const BOOT_LINES = [
  'DEXLY OS v2.0',
  '> POWER ............. OK',
  '> DISPLAY ........... OK',
  '> AUDIO ............. OK',
]

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Opening sequence: cover slides up → screen powers on → boot log types out →
// species database is loaded (from local storage or PokéAPI) → logo + "press start".
export default function Welcome() {
  const [phase, setPhase] = useState('closed') // closed | opening | booting | ready
  const [lineCount, setLineCount] = useState(0)
  const [dbLine, setDbLine] = useState(null)
  const skipped = useRef(false)

  useEffect(() => {
    let cancelled = false
    const reduced = prefersReducedMotion()
    const stop = () => cancelled || skipped.current
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, reduced ? 0 : ms))

    async function run() {
      await wait(350)
      if (stop()) return
      setPhase('opening')
      await wait(850)
      if (stop()) return
      setPhase('booting')
      for (let i = 1; i <= BOOT_LINES.length; i++) {
        await wait(i === 1 ? 450 : 260)
        if (stop()) return
        setLineCount(i)
      }

      let line
      try {
        const [data] = await Promise.all([loadDexList(), wait(600)])
        line = `> SPECIES DATABASE .. ${data.items.length} ${data.source === 'cache' ? 'LOCAL' : 'SYNCED'}`
      } catch {
        line = '> SPECIES DATABASE .. OFFLINE'
      }
      if (cancelled) return
      setDbLine(line)
      await wait(500)
      if (stop()) return
      setPhase('ready')
    }

    run()
    return () => {
      cancelled = true
    }
  }, [])

  // Tap the screen to skip the animation.
  const skip = () => {
    if (phase === 'ready') return
    skipped.current = true
    setLineCount(BOOT_LINES.length)
    setPhase('ready')
  }

  const powered = phase === 'booting' || phase === 'ready'

  return (
    <main className="boot-page">
      <div className="device">
        <div className="device__top">
          <span className="device__power">
            <span className={`device__led${powered ? ' is-on' : ''}`} aria-hidden="true" />
            PWR
          </span>
          <span className="device__model">DX-01</span>
        </div>

        <div className="device__bezel">
          <div
            className={`screen screen--${phase}`}
            onClick={skip}
            role="presentation"
          >
            <div className="screen__content" aria-live="polite">
              <div className="screen__log">
                {BOOT_LINES.slice(0, lineCount).map((line) => (
                  <p key={line}>{line}</p>
                ))}
                {dbLine && <p>{dbLine}</p>}
                {phase === 'booting' && (
                  <p className="screen__cursor" aria-hidden="true">
                    _
                  </p>
                )}
              </div>

              {phase === 'ready' && (
                <>
                  <div className="screen__center">
                    <h1 className="screen__logo">
                      <span aria-hidden="true">DEXLY</span>
                      <span className="sr-only">Welcome to Dexly</span>
                    </h1>
                    <p className="screen__tagline">Every Pokémon. In your pocket.</p>
                  </div>
                  <p className="screen__prompt" aria-hidden="true">
                    PRESS START<span className="screen__blink">_</span>
                  </p>
                </>
              )}
            </div>

            <span className="screen__scanlines" aria-hidden="true" />

            <div className="screen__cover" aria-hidden="true">
              <span className="screen__cover-mark">DEXLY</span>
              <span className="screen__cover-grip" />
            </div>
          </div>
        </div>

        <div className="device__hardware" aria-hidden="true">
          <span className="device__grille">
            <span />
            <span />
            <span />
            <span />
            <span />
          </span>
          <span className="device__knob" />
        </div>

        <div className={`device__actions${phase === 'ready' ? ' is-ready' : ''}`}>
          <Button onClick={() => navigate('/dex')}>Start</Button>
        </div>

        <p className="device__brand" aria-hidden="true">
          DEXLY <span>FIELD UNIT</span>
        </p>
      </div>
    </main>
  )
}
