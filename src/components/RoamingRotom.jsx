import { useEffect, useRef } from 'react'

import { getAudioContext } from '../lib/audio.js'
import { dailyRotomGift, describeGift } from '../lib/bag.js'
import { buzzPhone } from '../lib/buzz.js'
import { playCry, START_SCREEN_CRY } from '../lib/cry.js'
import { artworkUrl, SPRITES } from '../lib/pokeapi.js'
import { sfxFlash, sfxZap } from '../lib/sfx.js'
import { rotomSyllable, speak, stopSpeaking } from '../lib/voice.js'
import './RoamingRotom.css'

const ROTOM = 479
// Rotom's animated sprite (Pokémon Showdown GIF, 105×70), drawn at 2× with crisp pixels.
const SPRITE = `${SPRITES}/other/showdown/${ROTOM}.gif`
const W = 210
const H = 140

// What Rotom "says" when tapped: electric gibberish.
const LINES = [
  'Bzzt! Zzzt-zzt! Rotom-rotom!',
  'Kzzzt… bzz-bzz-BZZZT! ⚡',
  'Zzt! Zzzap! Zi-zi-zi-zzzt!',
  'Bzzrrt? Rrrotom! Zzt-zzt!',
  'Vrrrm… BZZT! Zzzt… ROTOM!',
]

const rand = (min, max) => min + Math.random() * (max - min)
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const soundOn = () => getAudioContext()?.state === 'running'

/**
 * A Rotom that roams the area like it lives in the phone: it hovers, then zips somewhere else
 * along a jagged lightning path (with a zap sound, a bolt left behind and sparks where it
 * lands), now and then zooms up close, and sometimes cries.
 * Tap it: flash, it jumps right up to the screen, cries, the phone buzzes and a game-style
 * dialogue box types out its electric chatter; tap again (or wait) and it zips off.
 * `avoidBottom`: pixels at the bottom to keep clear, or `floorRef`: an element Rotom stays above
 * (GET STARTED). `onTalkingChange(bool)`: dialogue open.
 * Always moves, like the grid. Animated directly on the elements (no re-renders).
 */
export default function RoamingRotom({ avoidBottom = 0, floorRef = null, onTalkingChange }) {
  const layerRef = useRef(null)
  const rotomRef = useRef(null)
  const faceRef = useRef(null)
  const boltRef = useRef(null)
  const sparkRef = useRef(null)
  const flashRef = useRef(null)
  const dialogRef = useRef(null)
  const avoidRef = useRef(avoidBottom)
  const floorElRef = useRef(floorRef)
  const talkChangeRef = useRef(onTalkingChange)
  const actionsRef = useRef({ tapRotom: () => {}, tapLayer: () => {} })

  useEffect(() => {
    talkChangeRef.current = onTalkingChange
  }, [onTalkingChange])

  useEffect(() => {
    avoidRef.current = avoidBottom
    floorElRef.current = floorRef
  }, [avoidBottom, floorRef])

  useEffect(() => {
    const layer = layerRef.current
    const rotom = rotomRef.current
    const face = faceRef.current
    const bolt = boltRef.current
    const spark = sparkRef.current
    const flash = flashRef.current
    const dialog = dialogRef.current
    const dialogText = dialog.querySelector('.rotom-dialog__text')
    let alive = true
    let pos = null // { x, y, s } — centre of Rotom, in layer pixels
    let skipHover = null
    let currentDash = Promise.resolve()
    let talkPromise = null
    let advance = null // closes / fast-forwards the dialogue

    const bounds = () => {
      const rect = layer.getBoundingClientRect()
      const floor = floorElRef.current?.current?.getBoundingClientRect()
      const height = floor ? floor.top - rect.top - 6 : rect.height - avoidRef.current
      return { width: rect.width, height: Math.max(160, height) }
    }

    const place = ({ x, y, s }) => `translate(${x - W / 2}px, ${y - H / 2}px) scale(${s})`

    // Somewhere new, far enough away to feel like a zip. Sometimes a "zoom in" up close.
    const pickTarget = () => {
      const { width, height } = bounds()
      const zoom = Math.random() < 0.22
      const s = zoom ? rand(1.3, 1.75) : rand(0.5, 0.85)
      const mx = (W * s) / 2 + 8
      const my = (H * s) / 2 + 8
      const clampX = (v) => Math.min(width - mx, Math.max(mx, v))
      const clampY = (v) => Math.min(height - my, Math.max(my, v))
      if (zoom) return { x: clampX(width / 2 + rand(-40, 40)), y: clampY(height * 0.42 + rand(-50, 50)), s, zoom }
      let best = null
      for (let i = 0; i < 6; i++) {
        const t = { x: clampX(rand(0, width)), y: clampY(rand(0, height)), s, zoom }
        const d = pos ? Math.hypot(t.x - pos.x, t.y - pos.y) : 0
        if (!best || d > best.d) best = { ...t, d }
        if (d > Math.min(width, height) * 0.45) break
      }
      return best
    }

    // Jagged path from a to b: like a lightning strike, 2–3 kinks sideways.
    const zigzag = (a, b) => {
      const kinks = Math.random() < 0.5 ? 2 : 3
      const dx = b.x - a.x
      const dy = b.y - a.y
      const len = Math.hypot(dx, dy) || 1
      const nx = -dy / len
      const ny = dx / len
      const points = [a]
      for (let i = 1; i <= kinks; i++) {
        const t = i / (kinks + 1)
        const off = rand(0.12, 0.28) * len * (i % 2 ? 1 : -1)
        points.push({ x: a.x + dx * t + nx * off, y: a.y + dy * t + ny * off, s: a.s + (b.s - a.s) * t })
      }
      points.push(b)
      return points
    }

    const flashBolt = (points) => {
      const { width, height } = layer.getBoundingClientRect()
      bolt.setAttribute('viewBox', `0 0 ${width} ${height}`)
      const d = points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
      for (const path of bolt.querySelectorAll('path')) path.setAttribute('d', d)
      bolt.animate(
        [
          { opacity: 0 },
          { opacity: 1, offset: 0.12 },
          { opacity: 0.35, offset: 0.3 },
          { opacity: 0.9, offset: 0.45 },
          { opacity: 0 },
        ],
        { duration: 520, easing: 'ease-out' },
      )
    }

    const burst = (p) => {
      spark.style.transform = `translate(${p.x}px, ${p.y}px) scale(${Math.max(0.7, p.s)})`
      spark.classList.remove('is-on')
      void spark.offsetWidth // restart the CSS animation
      spark.classList.add('is-on')
    }

    const dash = (target, { quiet = false } = {}) => {
      currentDash = (async () => {
        const points = zigzag(pos, target)
        // Face the way it's going (the sprite looks left).
        face.style.transform = target.x > pos.x ? 'scaleX(-1)' : 'scaleX(1)'
        rotom.classList.add('is-dashing')
        flashBolt(points)
        if (!quiet) sfxZap(target.zoom ? 1.3 : rand(0.6, 1))
        const animation = rotom.animate(
          points.map((p) => ({ transform: place(p) })),
          { duration: target.zoom ? 420 : rand(240, 360), easing: 'cubic-bezier(0.7, 0, 0.3, 1)', fill: 'forwards' },
        )
        await animation.finished.catch(() => {})
        rotom.style.transform = place(target)
        animation.cancel()
        rotom.classList.remove('is-dashing')
        pos = target
        burst(target)
      })()
      return currentDash
    }

    const hover = (ms) =>
      new Promise((resolve) => {
        const timer = setTimeout(resolve, ms)
        skipHover = () => {
          clearTimeout(timer)
          resolve()
        }
      })

    // Type the line out like a game's dialogue box, with an electric blip per syllable.
    const typeLine = (line) =>
      new Promise((resolve) => {
        let i = 0
        let timer = null
        const finish = () => {
          clearTimeout(timer)
          stopSpeaking()
          dialogText.textContent = line
          dialog.classList.add('is-done')
          resolve()
        }
        advance = finish
        const step = () => {
          if (!alive) return resolve()
          i += 1
          dialogText.textContent = line.slice(0, i)
          if (i % 2 === 1) rotomSyllable(line, i - 1)
          if (i >= line.length) finish()
          else timer = setTimeout(step, line[i - 1] === '!' || line[i - 1] === '…' ? 160 : 42)
        }
        step()
      })

    const talk = async () => {
      talkChangeRef.current?.(true)
      layer.classList.add('is-talking')
      await currentDash
      if (!alive) return

      // Flash, buzz, and Rotom jumps right up to the screen.
      sfxFlash()
      buzzPhone()
      flash.animate([{ opacity: 0 }, { opacity: 0.9 }, { opacity: 0 }], { duration: 360, easing: 'ease-out' })
      const { width, height } = layer.getBoundingClientRect()
      await dash({ x: width / 2, y: height * 0.4, s: (width * 1.15) / W, zoom: true }, { quiet: true })
      if (!alive) return
      if (soundOn()) playCry(ROTOM, undefined, { volume: START_SCREEN_CRY })

      // Dialogue
      dialog.classList.remove('is-done')
      dialogText.textContent = ''
      dialog.classList.add('is-open')
      const pause = (ms) =>
        new Promise((resolve) => {
          const timer = setTimeout(resolve, ms)
          advance = () => {
            clearTimeout(timer)
            resolve()
          }
        })
      const line = LINES[Math.floor(Math.random() * LINES.length)]
      speak(line)
      await typeLine(line)
      await pause(1600)
      // Once a day, Rotom has a little present for you.
      const gift = alive ? dailyRotomGift('rotom', 'Rotom') : null
      if (gift) {
        const giftLine = `Bzzt! I found something for you: ${describeGift(gift)}! Come back tomorrow for more! Zzt!`
        dialog.classList.remove('is-done')
        speak(giftLine)
        await typeLine(giftLine)
        await pause(2200)
      }
      advance = null
      stopSpeaking()
      dialog.classList.remove('is-open')
      layer.classList.remove('is-talking')
      talkChangeRef.current?.(false)
      if (!alive) return
      await wait(120)
      // …and zips off, back to roaming.
      await dash(pickTarget())
    }

    async function roam() {
      // Appear somewhere with a spark.
      const { width, height } = bounds()
      pos = { x: rand(width * 0.25, width * 0.75), y: rand(height * 0.15, height * 0.6), s: 0.65 }
      rotom.style.transform = place(pos)
      await wait(900)
      if (!alive) return
      rotom.classList.add('is-here')
      burst(pos)
      sfxZap(0.7)
      while (alive) {
        await hover(pos.zoom ? rand(1400, 2200) : rand(650, 1700))
        if (talkPromise) await talkPromise
        if (!alive) return
        await dash(pickTarget())
        // Every so often: a quick double-zip, like a flicker of lightning.
        if (alive && Math.random() < 0.3 && !pos.zoom) {
          await wait(rand(60, 140))
          await dash(pickTarget())
        }
        // …and now and then it cries.
        if (alive && !talkPromise && Math.random() < 0.15 && soundOn()) playCry(ROTOM, undefined, { volume: START_SCREEN_CRY })
      }
    }

    actionsRef.current = {
      // Tapped Rotom: the big close-up with dialogue (or skip ahead if it's already talking).
      tapRotom: () => {
        if (talkPromise) return advance?.()
        talkPromise = talk().finally(() => {
          talkPromise = null
        })
        skipHover?.()
      },
      // Tapped anywhere while it talks: fast-forward / close the dialogue.
      tapLayer: () => advance?.(),
    }

    const start = () => alive && roam()
    const img = rotom.querySelector('img')
    if (img.complete && img.naturalWidth) start()
    else img.addEventListener('load', start, { once: true })

    return () => {
      alive = false
      skipHover?.()
      advance?.()
      img.removeEventListener('load', start)
      rotom.getAnimations().forEach((a) => a.cancel())
    }
  }, [])

  return (
    <div
      className="rotom-roam"
      ref={layerRef}
      data-sfx="off"
      onClick={(event) => {
        // Only reachable while Rotom talks (the layer ignores taps otherwise).
        event.stopPropagation()
        actionsRef.current.tapLayer()
      }}
      role="presentation"
    >
      <svg className="rotom-roam__bolt" ref={boltRef} preserveAspectRatio="none" aria-hidden="true">
        <path className="rotom-roam__bolt-glow" />
        <path className="rotom-roam__bolt-core" />
      </svg>
      <span className="rotom-roam__spark" ref={sparkRef} aria-hidden="true">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <i key={i} style={{ '--a': `${i * 60 + 15}deg` }} />
        ))}
      </span>
      <button
        type="button"
        className="rotom-roam__rotom"
        ref={rotomRef}
        tabIndex={-1}
        aria-label="Rotom"
        onClick={(event) => {
          event.stopPropagation() // don't also start the game
          actionsRef.current.tapRotom()
        }}
      >
        <span className="rotom-roam__face" ref={faceRef}>
          <img
            src={SPRITE}
            alt=""
            width={W}
            height={H}
            crossOrigin="anonymous"
            draggable="false"
            // No sprite reachable: use the official artwork instead.
            onError={(event) => {
              const img = event.currentTarget
              if (!img.src.endsWith('.png')) img.src = artworkUrl(ROTOM)
            }}
          />
        </span>
      </button>
      <span className="rotom-roam__flash" ref={flashRef} aria-hidden="true" />
      <div className="rotom-dialog" ref={dialogRef} role="status" aria-live="polite">
        <span className="rotom-dialog__name">Rotom</span>
        <p className="rotom-dialog__text" />
        <span className="rotom-dialog__next" aria-hidden="true">
          ▼
        </span>
      </div>
    </div>
  )
}
