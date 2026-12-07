import { useEffect, useRef } from 'react'

import './ZMoveEffect.css'

// Gigantamax (about 3 seconds) over the battle field: the sky turns dark red and Dynamax clouds
// roll in, red lightning flickers, a pillar of red-pink Dynamax energy pours down onto your
// partner from the clouds, it swells with energy — and bursts (at GMAX_BURST) into its huge
// Gigantamax form. With `ending`, it plays backwards and smaller: red energy bursts off as it
// shrinks back to normal.

export const GMAX_DURATION = 3000
export const GMAX_BURST = 2100
export const GMAX_END_DURATION = 1200

const clamp01 = (t) => Math.max(0, Math.min(1, t))
const phase = (t, from, to) => clamp01((t - from) / (to - from))
const ease = (t) => 1 - (1 - t) ** 3
const rand = (a, b) => a + Math.random() * (b - a)

function bolt(ctx, x1, y1, x2, y2, spread) {
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  for (let i = 1; i < 7; i++) {
    const k = i / 7
    ctx.lineTo(x1 + (x2 - x1) * k + rand(-spread, spread), y1 + (y2 - y1) * k)
  }
  ctx.lineTo(x2, y2)
  ctx.stroke()
}

/** The Dynamax clouds across the top of the field (also used while Gigantamaxed). */
function drawClouds(ctx, w, h, ms, alpha, puffs) {
  if (alpha <= 0) return
  ctx.save()
  ctx.globalAlpha = alpha
  const g = ctx.createLinearGradient(0, 0, 0, h * 0.4)
  g.addColorStop(0, 'rgba(120, 0, 40, 0.75)')
  g.addColorStop(1, 'rgba(120, 0, 40, 0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h * 0.4)
  for (const p of puffs) {
    const x = ((p.x + ms * p.v) % (w + 160)) - 80
    const r = p.r
    const cg = ctx.createRadialGradient(x, p.y, 0, x, p.y, r)
    cg.addColorStop(0, 'rgba(255, 70, 120, 0.55)')
    cg.addColorStop(0.6, 'rgba(170, 20, 70, 0.45)')
    cg.addColorStop(1, 'rgba(90, 0, 40, 0)')
    ctx.fillStyle = cg
    ctx.beginPath()
    ctx.arc(x, p.y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

const makePuffs = (w, h) =>
  Array.from({ length: 14 }, () => ({ x: rand(0, w + 160), y: rand(-10, h * 0.16), r: rand(30, 60), v: rand(0.006, 0.02) }))

/** Plays once per `playKey`. */
export default function GigantamaxEffect({ playKey, ending = false }) {
  const canvas = useRef(null)

  useEffect(() => {
    const el = canvas.current
    if (!el) return undefined
    const rect = el.getBoundingClientRect()
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    el.width = rect.width * dpr
    el.height = rect.height * dpr
    const ctx = el.getContext('2d')
    ctx.scale(dpr, dpr)
    const w = rect.width
    const h = rect.height
    const field = el.parentElement
    const sprite = field?.querySelector('.field__partner')?.getBoundingClientRect()
    const box = field?.getBoundingClientRect()
    const P =
      sprite?.width && box
        ? { x: sprite.left - box.left + sprite.width / 2, y: Math.min(h - 30, sprite.top - box.top + sprite.height * 0.6) }
        : { x: w / 2 - 90 * (h / 300), y: 215 * (h / 300) }
    const puffs = makePuffs(w, h)
    const sparks = Array.from({ length: 40 }, () => ({ a: rand(0, Math.PI * 2), v: rand(50, 150), r: rand(2, 5) }))
    const length = ending ? GMAX_END_DURATION : GMAX_DURATION
    const start = performance.now()
    let frame = 0

    const tick = (now) => {
      const ms = now - start
      const t = Math.min(1, ms / length)
      ctx.clearRect(0, 0, w, h)
      if (ending) {
        // red energy bursts off as it shrinks
        const k = ease(t)
        ctx.fillStyle = `rgba(255, 60, 110, ${0.35 * (1 - t)})`
        ctx.fillRect(0, 0, w, h)
        for (const s of sparks) {
          ctx.fillStyle = `rgba(255, ${80 + s.r * 20}, 140, ${1 - t})`
          ctx.beginPath()
          ctx.arc(P.x + Math.cos(s.a) * s.v * k * 1.3, P.y - 30 + Math.sin(s.a) * s.v * k, s.r, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.strokeStyle = `rgba(255, 120, 170, ${1 - t})`
        ctx.lineWidth = 5
        ctx.beginPath()
        ctx.ellipse(P.x, P.y + 20, 20 + 150 * k, 8 + 40 * k, 0, 0, Math.PI * 2)
        ctx.stroke()
      } else {
        const burst = GMAX_BURST / GMAX_DURATION
        // a dark red sky, and the clouds roll in
        const dark = ease(phase(t, 0, 0.15)) * (1 - 0.6 * phase(t, burst, 1))
        ctx.fillStyle = `rgba(60, 0, 20, ${0.5 * dark})`
        ctx.fillRect(0, 0, w, h)
        drawClouds(ctx, w, h, ms, ease(phase(t, 0, 0.25)), puffs)
        // red lightning in the clouds
        if (t < burst && Math.floor(ms / 90) % 5 === 0) {
          ctx.strokeStyle = 'rgba(255, 90, 140, 0.9)'
          ctx.lineWidth = 2
          const x = rand(0, w)
          bolt(ctx, x, 0, x + rand(-40, 40), rand(30, h * 0.35), 12)
        }
        // the Dynamax energy pours down onto your partner
        const pour = phase(t, 0.2, 0.5)
        if (pour > 0 && t < burst + 0.05) {
          const bottom = P.y * ease(pour)
          const width = 26 + 12 * Math.sin(ms / 50)
          const g = ctx.createLinearGradient(P.x - width, 0, P.x + width, 0)
          g.addColorStop(0, 'rgba(255, 40, 100, 0)')
          g.addColorStop(0.5, 'rgba(255, 220, 235, 0.95)')
          g.addColorStop(1, 'rgba(255, 40, 100, 0)')
          ctx.fillStyle = g
          ctx.fillRect(P.x - width, 0, width * 2, bottom)
        }
        // it swells with red energy
        const swell = phase(t, 0.45, burst)
        if (swell > 0 && t < burst) {
          const r = 30 + 90 * ease(swell) + 6 * Math.sin(ms / 40)
          const g = ctx.createRadialGradient(P.x, P.y - 20, 0, P.x, P.y - 20, r)
          g.addColorStop(0, 'rgba(255, 255, 255, 0.95)')
          g.addColorStop(0.4, 'rgba(255, 90, 150, 0.75)')
          g.addColorStop(1, 'rgba(180, 0, 60, 0)')
          ctx.fillStyle = g
          ctx.beginPath()
          ctx.arc(P.x, P.y - 20, r, 0, Math.PI * 2)
          ctx.fill()
        }
        // the burst
        const pop = phase(t, burst, Math.min(1, burst + 0.3))
        if (pop > 0 && pop < 1) {
          ctx.fillStyle = `rgba(255, 235, 245, ${0.85 * (1 - pop)})`
          ctx.fillRect(0, 0, w, h)
          ctx.strokeStyle = `rgba(255, 70, 130, ${1 - pop})`
          ctx.lineWidth = 7
          ctx.beginPath()
          ctx.ellipse(P.x, P.y + 10, 40 + 200 * pop, 14 + 60 * pop, 0, 0, Math.PI * 2)
          ctx.stroke()
          for (const s of sparks) {
            ctx.fillStyle = `rgba(255, 120, 170, ${1 - pop})`
            ctx.beginPath()
            ctx.arc(P.x + Math.cos(s.a) * s.v * 1.8 * pop, P.y - 30 + Math.sin(s.a) * s.v * 1.2 * pop, s.r, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      }
      if (t < 1) frame = requestAnimationFrame(tick)
      else ctx.clearRect(0, 0, w, h)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playKey, ending])

  return <canvas ref={canvas} className="zmove-fx" aria-hidden="true" />
}

/** The Dynamax clouds that stay over the field while your partner is Gigantamaxed. */
export function DynamaxSky() {
  const canvas = useRef(null)
  useEffect(() => {
    const el = canvas.current
    if (!el) return undefined
    const rect = el.getBoundingClientRect()
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    el.width = rect.width * dpr
    el.height = rect.height * dpr
    const ctx = el.getContext('2d')
    ctx.scale(dpr, dpr)
    const w = rect.width
    const h = rect.height
    const puffs = makePuffs(w, h)
    const start = performance.now()
    let frame = 0
    const tick = (now) => {
      const ms = now - start
      ctx.clearRect(0, 0, w, h)
      drawClouds(ctx, w, h, ms, Math.min(1, ms / 400), puffs)
      // now and then a flicker of red lightning
      if (Math.floor(ms / 120) % 23 === 0) {
        ctx.strokeStyle = 'rgba(255, 90, 140, 0.8)'
        ctx.lineWidth = 2
        const x = (Math.floor(ms / 2760) * 137) % w
        bolt(ctx, x, 0, x + 20, h * 0.22, 10)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])
  return <canvas ref={canvas} className="zmove-fx dynamax-sky" aria-hidden="true" />
}
