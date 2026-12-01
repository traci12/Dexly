import { useEffect, useRef, useState } from 'react'

import rotomPhone from '../../assets/icons/rotom-phone.webp'
import DancingRotom from '../../components/DancingRotom.jsx'
import { dailyRotomGift } from '../../lib/bag.js'
import DexlyLogo from '../../components/DexlyLogo.jsx'
import FormEffect from '../../components/FormEffect.jsx'
import MovingGrid from '../../components/MovingGrid.jsx'
import RoamingRotom from '../../components/RoamingRotom.jsx'
import useTypewriter from '../../hooks/useTypewriter.js'
import { navigate } from '../../hooks/useHashRoute.js'
import { loadDexList, SPRITES } from '../../lib/pokeapi.js'
import { sfxStart } from '../../lib/sfx.js'
import { checkForUpdate, waitForUpdate } from '../../lib/update.js'
import './Welcome.css'

const STEPS = ['Powering on', 'Starting display', 'Checking for updates']

// What Rotom says on the splash screen, every time the app opens: what Dexly is, and that it's
// an unofficial, non-commercial fan project.
const INTRO = [
  'Bzzt! Hi, I’m Rotom! Welcome to Dexly, a fan-made Pokédex. Look up every Pokémon’s types, stats, forms, evolutions, moves and cries! Zzt!',
  'Just so you know: Dexly is a free fan project for information only, with no commercial use. It’s not affiliated with Nintendo, Creatures, GAME FREAK or The Pokémon Company, and claims no copyrights. Data comes from PokéAPI. Bzzt!',
]
const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

// Start screen (inside the phone frame, see PhoneShell): it powers on (start-up steps, the
// last one really loads the species list) while Rotom introduces Dexly and its fan-project
// disclaimer in a dialogue box (every launch; tap to speed up / go on), then shows a
// game-style title screen with a blinking GET STARTED. Tap anywhere (or press Enter) to start.
// While the roaming Rotom is talking, a tap only closes its dialogue.
// Who gives the present when you tap a dancing Rotom form
const FORM_NAMES = { heat: 'Heat Rotom', wash: 'Wash Rotom', frost: 'Frost Rotom', fan: 'Fan Rotom', mow: 'Mow Rotom' }

export default function Welcome() {
  const [phase, setPhase] = useState('logo') // logo | booting | ready (boot done) | starting
  const [introPage, setIntroPage] = useState(0)
  const [done, setDone] = useState(0)
  const [dbLabel, setDbLabel] = useState('Loading Pokémon data')
  const [updateLabel, setUpdateLabel] = useState(null)
  const [dbDone, setDbDone] = useState(false)
  const [talking, setTalking] = useState(false)
  const [fx, setFx] = useState(null) // a Rotom form's attack over the screen: { type, from, key }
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
      setPhase('ready')
    }

    run()
    return () => {
      cancelled = true
    }
  }, [])

  // Splash dialogue (Rotom's intro + disclaimer), then the title screen once start-up is done too.
  const introDone = introPage >= INTRO.length
  const intro = useTypewriter(introDone ? '' : INTRO[introPage], { speed: 24, delay: 700 })
  const view = phase === 'starting' ? 'starting' : phase === 'ready' ? (introDone ? 'title' : 'booting') : phase

  const advanceIntro = () => {
    if (introDone) return
    if (!intro.done) return intro.skip()
    const next = introPage + 1
    setIntroPage(next)
    // Finished talking before start-up did: skip the rest of the start-up.
    if (next >= INTRO.length && phase !== 'ready') {
      skipped.current = true
      setDone(STEPS.length)
      setPhase('ready')
    }
  }

  // Title screen: Enter / Space start the game, like pressing START.
  useEffect(() => {
    if (view !== 'title' || talking) return undefined
    const onKey = (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        startButton.current?.click()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [view, talking])

  // Splash dialogue: Enter / Space go on too.
  useEffect(() => {
    if (introDone) return undefined
    const onKey = (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        advanceIntro()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const start = () => {
    if (view !== 'title' || talking) return
    sfxStart()
    setPhase('starting')
    setTimeout(() => navigate('/dex'), prefersReducedMotion() ? 0 : 520)
  }

  // Tap anywhere: moves Rotom's splash dialogue on; on the title screen, starts the game.
  const onScreenTap = () => {
    if (talking) return // the tap closes the roaming Rotom's dialogue instead
    if (view === 'title') start()
    else advanceIntro()
  }

  const progress = (done + (dbDone ? 1 : 0)) / (STEPS.length + 1)
  const onTitle = view === 'title' || view === 'starting'

  return (
    <main
      className={`welcome has-grid welcome--${view}${fx ? ` fx-${fx.type}` : ''}`}
      onClick={onScreenTap}
      role="presentation"
    >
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
            <li key={step} className={i < done ? 'is-done' : i === done && view === 'booting' ? 'is-active' : ''}>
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

      {/* Rotom's splash dialogue: what Dexly is + the fan-project disclaimer (every launch) */}
      {!introDone && (
        <div className="splash-talk" aria-live="polite">
          <img
            className="splash-talk__rotom"
            src={`${SPRITES}/other/showdown/479.gif`}
            alt=""
            crossOrigin="anonymous"
            draggable="false"
          />
          <div className="splash-talk__box">
            <span className="splash-talk__name">Rotom</span>
            <span className="splash-talk__page">
              {introPage + 1}/{INTRO.length}
            </span>
            <p className="splash-talk__text">{intro.shown}</p>
            {intro.done && (
              <span className="splash-talk__next">
                Tap to {introPage + 1 < INTRO.length ? 'continue' : 'start'} <span aria-hidden="true">▼</span>
              </span>
            )}
          </div>
        </div>
      )}

      {/* Title screen */}
      {onTitle && (
        <>
          {/* Rotom roams the whole screen; one of its forms dances at the bottom (new one each visit) */}
          <RoamingRotom onTalkingChange={setTalking} />
          <DancingRotom
            onAttack={(type, from) => {
              setFx({ type, from, key: Date.now() })
              // each Rotom form also has a present for you once a day (after its attack)
              setTimeout(() => dailyRotomGift(type, FORM_NAMES[type] ?? 'Rotom'), 2200)
            }}
          />
          <div className="title-screen">
            <DexlyLogo size="lg" heading />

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

            <p className="title-screen__foot">Fan-made · Not affiliated with Nintendo · Data from PokéAPI</p>
          </div>
        </>
      )}

      {fx && <FormEffect key={fx.key} type={fx.type} from={fx.from} onDone={() => setFx(null)} />}

      <span className="welcome__flash" aria-hidden="true" />
    </main>
  )
}
