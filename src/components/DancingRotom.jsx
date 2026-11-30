import { useEffect, useRef, useState } from 'react'

import { playCry, START_SCREEN_CRY } from '../lib/cry.js'
import { artworkUrl, SPRITES } from '../lib/pokeapi.js'
import { readPref, writePref } from '../lib/prefs.js'
import { buzzPhone } from '../lib/buzz.js'
import { sfxFire, sfxFreeze, sfxLeaves, sfxSplash, sfxWind } from '../lib/sfx.js'
import './DancingRotom.css'

// Rotom's appliance forms (PokéAPI Pokémon ids).
const FORMS = [
  { id: 10008, name: 'Heat Rotom', effect: 'heat' },
  { id: 10009, name: 'Wash Rotom', effect: 'wash' },
  { id: 10010, name: 'Frost Rotom', effect: 'frost' },
  { id: 10011, name: 'Fan Rotom', effect: 'fan' },
  { id: 10012, name: 'Mow Rotom', effect: 'mow' },
]

// Each form's attack sound
const EFFECT_SOUND = { heat: sfxFire, wash: sfxSplash, frost: sfxFreeze, fan: sfxWind, mow: sfxLeaves }

// A different form from last time, so each visit to the start screen brings a new dancer.
function pickForm() {
  const last = readPref('rotomForm', null)
  const choices = FORMS.filter((f) => f.id !== last)
  const form = choices[Math.floor(Math.random() * choices.length)]
  writePref('rotomForm', form.id)
  return form
}

// Dance moves on the spot (Web Animations keyframes on the sprite). No spins.
const MOVES = {
  bounce: { duration: 700, frames: ['translateY(0)', 'translateY(-16px)', 'translateY(0)', 'translateY(-9px)', 'translateY(0)'] },
  sway: { duration: 900, frames: ['rotate(0)', 'rotate(-12deg)', 'rotate(10deg)', 'rotate(-5deg)', 'rotate(0)'] },
  shimmy: { duration: 520, frames: ['translateX(0)', 'translateX(-8px)', 'translateX(8px)', 'translateX(-6px)', 'translateX(6px)', 'translateX(0)'] },
  squash: { duration: 560, frames: ['scale(1, 1)', 'scale(1.18, 0.82)', 'scale(0.88, 1.14)', 'scale(1, 1)'] },
  hop: { duration: 520, frames: ['translateY(0) scale(1, 1)', 'translateY(-24px) scale(0.94, 1.08)', 'translateY(0) scale(1.1, 0.9)', 'translateY(0) scale(1, 1)'] },
  bob: { duration: 800, frames: ['translateY(0) rotate(0)', 'translateY(-6px) rotate(-6deg)', 'translateY(0) rotate(0)', 'translateY(-6px) rotate(6deg)', 'translateY(0) rotate(0)'] },
}
const DANCES = Object.keys(MOVES)
// While walking: a bouncy little step, repeated.
const STEP = { duration: 300, frames: ['translateY(0) rotate(-3deg)', 'translateY(-7px) rotate(0deg)', 'translateY(0) rotate(3deg)'] }

const rand = (min, max) => min + Math.random() * (max - min)
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * One of Rotom's forms, picked at random on each visit, dancing at the bottom centre of the
 * start screen with its animated sprite. Mostly it dances on the spot; sometimes it strolls a
 * little left or right, and now and then it walks right off the screen and comes back.
 * Tap it for its cry and its attack over the whole screen (onAttack(effect, x 0–1)): Heat burns,
 * Wash splashes water, Frost freezes, Fan blows a gale, Mow blows leaves. Always moves.
 */
export default function DancingRotom({ onAttack }) {
  const [form] = useState(pickForm)
  const stageRef = useRef(null)
  const moverRef = useRef(null)
  const faceRef = useRef(null)
  const spriteRef = useRef(null)
  const shadowRef = useRef(null)
  const tapRef = useRef(() => 0.5)

  useEffect(() => {
    const stage = stageRef.current
    const mover = moverRef.current
    const face = faceRef.current
    const sprite = spriteRef.current
    const shadow = shadowRef.current
    let alive = true
    let x = 0 // offset from the centre, px
    let move = null
    let walk = null

    const perform = (name) => {
      const m = MOVES[name]
      move?.cancel()
      move = sprite.animate(
        m.frames.map((transform) => ({ transform })),
        { duration: m.duration, easing: 'ease-in-out' },
      )
      if (name === 'bounce' || name === 'hop') {
        shadow.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0.6)', opacity: 0.5 }, { transform: 'scaleX(1)' }], {
          duration: m.duration,
          easing: 'ease-in-out',
        })
      }
      return move.finished.catch(() => {})
    }

    // Walk to `target` (px from the centre), facing the way it goes (sprites look left).
    const walkTo = async (target, speed = 150) => {
      const distance = Math.abs(target - x)
      if (distance < 4) return
      face.style.transform = target > x ? 'scaleX(-1)' : 'scaleX(1)'
      const duration = Math.max(350, (distance / speed) * 1000)
      move?.cancel()
      move = sprite.animate(
        STEP.frames.map((transform) => ({ transform })),
        { duration: STEP.duration, direction: 'alternate', iterations: Math.ceil(duration / STEP.duration) },
      )
      walk = mover.animate([{ transform: `translateX(${x}px)` }, { transform: `translateX(${target}px)` }], {
        duration,
        easing: 'ease-in-out',
        fill: 'forwards',
      })
      await walk.finished.catch(() => {})
      mover.style.transform = `translateX(${target}px)`
      walk.cancel()
      move.cancel()
      x = target
    }

    async function dance() {
      await wait(1300) // after the title has landed
      while (alive) {
        const half = stage.getBoundingClientRect().width / 2
        const roam = Math.max(40, half - 90) // how far it strolls from the centre
        const roll = Math.random()
        if (roll < 0.12) {
          // Off the screen… and back the same way.
          const side = Math.random() < 0.5 ? -1 : 1
          await walkTo(side * (half + 130), 190)
          if (!alive) return
          await wait(rand(700, 1800))
          if (!alive) return
          await walkTo(side * rand(0, roam * 0.5), 170)
        } else if (roll < 0.35) {
          // A short stroll, staying near the middle (drifts back towards the centre).
          const target = Math.max(-roam, Math.min(roam, x * 0.4 + rand(-roam, roam) * 0.6))
          await walkTo(target)
        } else {
          await perform(DANCES[Math.floor(Math.random() * DANCES.length)])
        }
        if (!alive) return
        await wait(rand(100, 350))
      }
    }

    tapRef.current = () => {
      // lunge at the screen, then the attack
      move?.cancel()
      move = sprite.animate(
        [
          { transform: 'translateY(0) scale(1)' },
          { transform: 'translateY(-30px) scale(1.5)' },
          { transform: 'translateY(0) scale(1)' },
        ],
        { duration: 650, easing: 'ease-in-out' },
      )
      const stageRect = stage.getBoundingClientRect()
      const rect = mover.getBoundingClientRect()
      return (rect.left + rect.width / 2 - stageRect.left) / stageRect.width
    }

    dance()
    return () => {
      alive = false
      move?.cancel()
      walk?.cancel()
    }
  }, [])

  return (
    <div className="rotom-dancer" ref={stageRef}>
      <div className="rotom-dancer__mover" ref={moverRef}>
        <button
          type="button"
          className="rotom-dancer__btn"
          data-sfx="off"
          aria-label={`${form.name}: tap for its attack`}
          onClick={(event) => {
            event.stopPropagation() // don't start the game
            playCry(form.id, undefined, { volume: START_SCREEN_CRY })
            const x = tapRef.current() ?? 0.5
            EFFECT_SOUND[form.effect]?.()
            if (form.effect === 'wash' || form.effect === 'fan') buzzPhone([50, 40, 50])
            onAttack?.(form.effect, Math.max(0.1, Math.min(0.9, x)))
          }}
        >
          <span className="rotom-dancer__shadow" ref={shadowRef} aria-hidden="true" />
          <span className="rotom-dancer__face" ref={faceRef}>
            <span className="rotom-dancer__sprite" ref={spriteRef}>
              <img
                src={`${SPRITES}/other/showdown/${form.id}.gif`}
                alt=""
                crossOrigin="anonymous"
                draggable="false"
                onError={(event) => {
                  const img = event.currentTarget
                  if (!img.src.endsWith('.png')) img.src = artworkUrl(form.id)
                }}
              />
            </span>
          </span>
        </button>
      </div>
    </div>
  )
}
