import { useEffect, useRef } from 'react'

import './ZMoveEffect.css'

// Battle Bond (about 2.6 seconds) over the battle field, around your Greninja: the field dims,
// a column of water spirals up around it, it gathers into a giant water shuriken on its back,
// and the water bursts (at BOND_BURST) to reveal Ash-Greninja.

export const BOND_DURATION = 2600
export const BOND_BURST = 1750 // ms: when the water bursts (show Ash-Greninja then)

const clamp01 = (t) => Math.max(0, Math.min(1, t))
const phase = (t, from, to) => clamp01((t - from) / (to - from))
const ease = (t) => 1 - (1 - t) ** 3

function shuriken(ctx, x, y, r, spin, alpha) {
  if (alpha <= 0) return
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.translate(x, y)
  ctx.rotate(spin)
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.35, '#9fe3ff')
  g.addColorStop(1, '#1d6fe0')
  ctx.fillStyle = g
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'
  ctx.lineWidth = 2
  ctx.beginPath()
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    ctx.lineTo(Math.cos(a) * r * 0.32, Math.sin(a) * r * 0.32)
    ctx.quadraticCurveTo(Math.cos(a + 0.35) * r * 1.05, Math.sin(a + 0.35) * r * 1.05, Math.cos(a + Math.PI / 2) * r * 0.32, Math.sin(a + Math.PI / 2) * r * 0.32)
  }
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.9)'
  ctx.beginPath()
  ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

/** Plays once per `playKey`. */
export default function BattleBondEffect({ playKey }) {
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
    // your partner's sprite (its middle), or its platform
    const field = el.parentElement
    const sprite = field?.querySelector('.field__partner')?.getBoundingClientRect()
    const box = field?.getBoundingClientRect()
    const P =
      sprite?.width && box
        ? { x: sprite.left - box.left + sprite.width / 2, y: Math.min(h - 20, sprite.top - box.top + sprite.height * 0.55) }
        : { x: w / 2 - 90 * (h / 300), y: 205 * (h / 300) }
    const drops = Array.from({ length: 44 }, () => ({ a: Math.random() * Math.PI * 2, v: 40 + Math.random() * 90, r: 2 + Math.random() * 4 }))
    const start = performance.now()
    let frame = 0

    const tick = (now) => {
      const ms = now - start
      const t = Math.min(1, ms / BOND_DURATION)
      const burst = BOND_BURST / BOND_DURATION
      ctx.clearRect(0, 0, w, h)

      // the field dims, with a blue tint
      const dim = ease(phase(t, 0, 0.1)) * (1 - phase(t, burst, 1))
      ctx.fillStyle = `rgba(4, 20, 60, ${0.5 * dim})`
      ctx.fillRect(0, 0, w, h)

      // a water column spirals up around it
      const rise = phase(t, 0.03, burst)
      if (rise < 1) {
        ctx.lineCap = 'round'
        for (let s = 0; s < 3; s++) {
          ctx.beginPath()
          for (let i = 0; i <= 40; i++) {
            const k = i / 40
            const y = P.y + 50 - k * 150 * ease(rise)
            const a = k * 10 + ms / 140 + (s * Math.PI * 2) / 3
            const r = 30 + 12 * Math.sin(k * 5 + ms / 200)
            ctx.lineTo(P.x + Math.cos(a) * r, y + Math.sin(a) * 8)
          }
          ctx.strokeStyle = s === 1 ? 'rgba(220,245,255,0.9)' : 'rgba(60,160,255,0.85)'
          ctx.lineWidth = s === 1 ? 3 : 6
          ctx.stroke()
        }
        // droplets drawn in
        for (const d of drops) {
          const k = 1 - rise
          ctx.fillStyle = 'rgba(170,225,255,0.9)'
          ctx.beginPath()
          ctx.arc(P.x + Math.cos(d.a) * d.v * k * 1.4, P.y - 20 + Math.sin(d.a) * d.v * k, d.r, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // the giant water shuriken forms on its back, spins, and stays a moment after the burst
      const form = ease(phase(t, 0.35, burst))
      const after = 1 - phase(t, burst + 0.12, 1)
      shuriken(ctx, P.x - 6, P.y - 34, 12 + 34 * form, ms / 90, form * (t < burst ? 0.95 : after))

      // the burst: a splash ring and spray
      const pop = phase(t, burst, Math.min(1, burst + 0.3))
      if (pop > 0 && pop < 1) {
        ctx.fillStyle = `rgba(255,255,255,${0.8 * (1 - pop)})`
        ctx.fillRect(0, 0, w, h)
        ctx.strokeStyle = `rgba(120,200,255,${1 - pop})`
        ctx.lineWidth = 6
        ctx.beginPath()
        ctx.ellipse(P.x, P.y + 10, 30 + 140 * pop, 12 + 50 * pop, 0, 0, Math.PI * 2)
        ctx.stroke()
        for (const d of drops) {
          ctx.fillStyle = `rgba(150,215,255,${1 - pop})`
          ctx.beginPath()
          ctx.arc(P.x + Math.cos(d.a) * d.v * 1.6 * pop, P.y + Math.sin(d.a) * d.v * pop, d.r, 0, Math.PI * 2)
          ctx.fill()
        }
      }
      if (t < 1) frame = requestAnimationFrame(tick)
      else ctx.clearRect(0, 0, w, h)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playKey])

  return <canvas ref={canvas} className="zmove-fx" aria-hidden="true" />
}
