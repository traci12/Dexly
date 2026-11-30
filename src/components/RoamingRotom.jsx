import { useEffect, useRef } from 'react'

import { playCry } from '../lib/cry.js'
import { artworkUrl, SPRITES } from '../lib/pokeapi.js'
import './RoamingRotom.css'

const ROTOM = 479
// Rotom's animated sprite (Pokémon Showdown GIF, 105×70), drawn at 2× with crisp pixels.
const SPRITE = `${SPRITES}/other/showdown/${ROTOM}.gif`
const W = 210
const H = 140

const rand = (min, max) => min + Math.random() * (max - min)
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * A Rotom that roams the area like it's living in the phone: it hovers, then zips somewhere
 * else along a jagged lightning path (with a bolt left behind and sparks where it lands), and
 * now and then zooms right up to the screen, growing big, before darting away again.
 * Tap it to hear its cry. `avoidBottom`: pixels at the bottom to keep clear (the white panel).
 * Always moves, like the grid. Everything is animated directly on the elements (no re-renders).
 */
export default function RoamingRotom({ avoidBottom = 0 }) {
  const layerRef = useRef(null)
  const rotomRef = useRef(null)
  const faceRef = useRef(null)
  const boltRef = useRef(null)
  const sparkRef = useRef(null)
  const avoidRef = useRef(avoidBottom)
  const kickRef = useRef(null)

  useEffect(() => {
    avoidRef.current = avoidBottom
    // The panel just slid up: zip out from behind it right away.
    if (avoidBottom) kickRef.current?.()
  }, [avoidBottom])

  useEffect(() => {
    const layer = layerRef.current
    const rotom = rotomRef.current
    const face = faceRef.current
    const bolt = boltRef.current
    const spark = sparkRef.current
    let alive = true
    let pos = null // { x, y, s } — centre of Rotom, in layer pixels
    let skipHover = null

    const bounds = () => {
      const { width, height } = layer.getBoundingClientRect()
      return { width, height: Math.max(160, height - avoidRef.current - (avoidRef.current ? 12 : 0)) }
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

    const dash = async (target) => {
      const points = zigzag(pos, target)
      // Face the way it's going (the sprite looks left).
      face.style.transform = target.x > pos.x ? 'scaleX(-1)' : 'scaleX(1)'
      rotom.classList.add('is-dashing')
      flashBolt(points)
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
    }

    const hover = (ms) =>
      new Promise((resolve) => {
        const timer = setTimeout(resolve, ms)
        skipHover = () => {
          clearTimeout(timer)
          resolve()
        }
      })

    async function roam() {
      // Appear somewhere with a spark.
      const { width, height } = bounds()
      pos = { x: rand(width * 0.25, width * 0.75), y: rand(height * 0.15, height * 0.6), s: 0.65 }
      rotom.style.transform = place(pos)
      await wait(900)
      if (!alive) return
      rotom.classList.add('is-here')
      burst(pos)
      while (alive) {
        await hover(pos.zoom ? rand(1400, 2200) : rand(650, 1700))
        if (!alive) return
        // Every so often: a quick double-zip, like a flicker of lightning.
        await dash(pickTarget())
        if (alive && Math.random() < 0.3 && !pos.zoom) {
          await wait(rand(60, 140))
          await dash(pickTarget())
        }
      }
    }

    // Tapped: cry, then zip off right away.
    kickRef.current = () => skipHover?.()

    const start = () => alive && roam()
    const img = rotom.querySelector('img')
    if (img.complete && img.naturalWidth) start()
    else img.addEventListener('load', start, { once: true })

    return () => {
      alive = false
      skipHover?.()
      img.removeEventListener('load', start)
      rotom.getAnimations().forEach((a) => a.cancel())
    }
  }, [])

  return (
    <div className="rotom-roam" ref={layerRef} aria-hidden="true">
      <svg className="rotom-roam__bolt" ref={boltRef} preserveAspectRatio="none">
        <path className="rotom-roam__bolt-glow" />
        <path className="rotom-roam__bolt-core" />
      </svg>
      <span className="rotom-roam__spark" ref={sparkRef}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <i key={i} style={{ '--a': `${i * 60 + 15}deg` }} />
        ))}
      </span>
      <button
        type="button"
        className="rotom-roam__rotom"
        ref={rotomRef}
        tabIndex={-1}
        onClick={(event) => {
          event.stopPropagation() // don't also skip the start-up animation
          playCry(ROTOM)
          kickRef.current?.()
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
    </div>
  )
}
