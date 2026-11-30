import { useEffect, useRef, useState } from 'react'

import { playCry } from '../lib/cry.js'
import { artworkUrl, SPRITES } from '../lib/pokeapi.js'
import { readPref, writePref } from '../lib/prefs.js'
import './DancingRotom.css'

// Rotom's appliance forms (PokéAPI Pokémon ids).
const FORMS = [
  { id: 10008, name: 'Heat Rotom' },
  { id: 10009, name: 'Wash Rotom' },
  { id: 10010, name: 'Frost Rotom' },
  { id: 10011, name: 'Fan Rotom' },
  { id: 10012, name: 'Mow Rotom' },
]

// A different form from last time, so each visit to the start screen brings a new dancer.
function pickForm() {
  const last = readPref('rotomForm', null)
  const choices = FORMS.filter((f) => f.id !== last)
  const form = choices[Math.floor(Math.random() * choices.length)]
  writePref('rotomForm', form.id)
  return form
}

// Dance moves (Web Animations keyframes on the sprite). Spins come up often.
const MOVES = {
  bounce: { duration: 700, frames: ['translateY(0)', 'translateY(-16px)', 'translateY(0)', 'translateY(-9px)', 'translateY(0)'] },
  sway: { duration: 900, frames: ['rotate(0)', 'rotate(-14deg)', 'rotate(12deg)', 'rotate(-6deg)', 'rotate(0)'] },
  spin: { duration: 650, frames: ['rotate(0)', 'rotate(360deg)'], easing: 'cubic-bezier(0.45, 0, 0.25, 1)' },
  twirl: { duration: 760, frames: ['rotateY(0)', 'rotateY(360deg)'], easing: 'cubic-bezier(0.45, 0, 0.25, 1)' },
  hopSpin: {
    duration: 820,
    frames: ['translateY(0) rotate(0)', 'translateY(-30px) rotate(180deg)', 'translateY(0) rotate(360deg)'],
  },
  shimmy: { duration: 520, frames: ['translateX(0)', 'translateX(-8px)', 'translateX(8px)', 'translateX(-6px)', 'translateX(6px)', 'translateX(0)'] },
  squash: { duration: 560, frames: ['scale(1, 1)', 'scale(1.18, 0.82)', 'scale(0.88, 1.14)', 'scale(1, 1)'] },
}
const PLAYLIST = ['bounce', 'sway', 'spin', 'twirl', 'hopSpin', 'shimmy', 'squash', 'spin', 'twirl', 'hopSpin']

/**
 * One of Rotom's forms, picked at random on each visit, dancing under GET STARTED with its
 * animated sprite: bounces, sways, shimmies and — often — spins. Tap it for its cry (and an
 * extra spin). Always moves, like the rest of the start screen.
 */
export default function DancingRotom() {
  const [form] = useState(pickForm)
  const spriteRef = useRef(null)
  const shadowRef = useRef(null)
  const spinNowRef = useRef(() => {})

  useEffect(() => {
    const sprite = spriteRef.current
    const shadow = shadowRef.current
    let alive = true
    let current = null
    let forced = null

    const perform = (name) => {
      const move = MOVES[name]
      current?.cancel()
      current = sprite.animate(
        move.frames.map((transform) => ({ transform })),
        { duration: move.duration, easing: move.easing ?? 'ease-in-out' },
      )
      // the shadow shrinks while it's in the air
      if (name === 'bounce' || name === 'hopSpin') {
        shadow.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0.6)', opacity: 0.5 }, { transform: 'scaleX(1)' }], {
          duration: move.duration,
          easing: 'ease-in-out',
        })
      }
      return current.finished.catch(() => {})
    }

    async function dance() {
      await new Promise((resolve) => setTimeout(resolve, 900)) // after the title has landed
      while (alive) {
        const name = forced ?? PLAYLIST[Math.floor(Math.random() * PLAYLIST.length)]
        forced = null
        await perform(name)
        if (!alive) return
        await new Promise((resolve) => setTimeout(resolve, 120 + Math.random() * 380))
      }
    }

    spinNowRef.current = () => {
      forced = null
      perform(Math.random() < 0.5 ? 'spin' : 'hopSpin')
    }

    dance()
    return () => {
      alive = false
      current?.cancel()
    }
  }, [])

  return (
    <button
      type="button"
      className="rotom-dancer"
      data-sfx="off"
      aria-label={`${form.name}: play its cry`}
      onClick={(event) => {
        event.stopPropagation() // don't start the game
        playCry(form.id)
        spinNowRef.current()
      }}
    >
      <span className="rotom-dancer__shadow" ref={shadowRef} aria-hidden="true" />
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
      <span className="rotom-dancer__name">{form.name}</span>
    </button>
  )
}
