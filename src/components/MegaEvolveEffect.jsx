import { useEffect, useRef } from 'react'

import './ZMoveEffect.css'

// The Mega Evolution scene (about 3 seconds) over the battle field, around your partner:
// the field darkens, rainbow ribbons of light spiral in like a double helix, a shell of light
// closes around it — and bursts (at BURST), revealing the Mega form with the Mega symbol.

export const MEGA_DURATION = 3000
export const MEGA_BURST = 2100 // ms: when the shell bursts (show the Mega sprite then)

const RAINBOW = ['#ff4d6d', '#ff9f1c', '#ffe14d', '#4dff88', '#4dc3ff', '#8a5cff', '#ff5ce1']
const clamp01 = (t) => Math.max(0, Math.min(1, t))
const phase = (t, from, to) => clamp01((t - from) / (to - from))
const ease = (t) => 1 - (1 - t) ** 3

function megaSymbol(ctx, x, y, r, alpha) {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.translate(x, y)
  const ring = ctx.createConicGradient ? ctx.createConicGradient(0, 0, 0) : null
  if (ring) RAINBOW.concat(RAINBOW[0]).forEach((c, i) => ring.addColorStop(i / RAINBOW.length, c))
  ctx.lineWidth = r * 0.22
  ctx.strokeStyle = ring ?? '#ff5ce1'
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.stroke()
  // the double helix inside
  ctx.lineWidth = r * 0.16
  ctx.lineCap = 'round'
  ctx.strokeStyle = '#fff'
  ctx.beginPath()
  ctx.moveTo(-r * 0.45, -r * 0.55)
  ctx.bezierCurveTo(r * 0.6, -r * 0.2, -r * 0.6, r * 0.2, r * 0.45, r * 0.55)
  ctx.stroke()
  ctx.strokeStyle = '#ffd23f'
  ctx.beginPath()
  ctx.moveTo(r * 0.45, -r * 0.55)
  ctx.bezierCurveTo(-r * 0.6, -r * 0.2, r * 0.6, r * 0.2, -r * 0.45, r * 0.55)
  ctx.stroke()
  ctx.restore()
}

/** Plays once per `playKey`. */
export default function MegaEvolveEffect({ playKey }) {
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
    const k = h / 300
    // your partner: on its platform, 90px left of the middle; its body's centre a bit above
    const P = { x: w / 2 - 90 * k, y: 205 * k }
    const shards = Array.from({ length: 36 }, () => ({ a: Math.random() * Math.PI * 2, v: 0.6 + Math.random() * 0.8, r: 3 + Math.random() * 6 }))
    const start = performance.now()
    let frame = 0

    const tick = (now) => {
      const ms = now - start
      const t = Math.min(1, ms / MEGA_DURATION)
      const burst = MEGA_BURST / MEGA_DURATION
      ctx.clearRect(0, 0, w, h)

      // darken the field (lifts after the burst)
      const dark = ease(phase(t, 0, 0.08)) * (1 - phase(t, burst, 1))
      ctx.fillStyle = `rgba(10, 5, 30, ${0.55 * dark})`
      ctx.fillRect(0, 0, w, h)

      // rainbow ribbons spiralling in (a double helix around your partner)
      const wrap = phase(t, 0.02, burst)
      if (wrap < 1) {
        ctx.lineWidth = 4
        ctx.lineCap = 'round'
        RAINBOW.forEach((color, i) => {
          ctx.strokeStyle = color
          ctx.globalAlpha = 0.9
          ctx.beginPath()
          for (let s = 0; s <= 40; s++) {
            const u = s / 40
            const radius = (1 - ease(wrap)) * 200 * u + 26
            const angle = i * ((Math.PI * 2) / RAINBOW.length) + u * 6 + t * 14
            const x = P.x + Math.cos(angle) * radius
            const y = P.y + Math.sin(angle) * radius * 0.7 - (1 - u) * 20
            if (s === 0) ctx.moveTo(x, y)
            else ctx.lineTo(x, y)
          }
          ctx.stroke()
        })
        ctx.globalAlpha = 1
      }

      // the shell of light closing around it, pulsing faster before it bursts
      const shell = ease(phase(t, 0.3, burst))
      if (t < burst && shell > 0) {
        const pulse = 1 + Math.sin(ms / (60 - 40 * shell)) * 0.04
        const g = ctx.createRadialGradient(P.x, P.y, 4, P.x, P.y, 80 * k * pulse)
        g.addColorStop(0, `rgba(255,255,255,${0.95 * shell})`)
        g.addColorStop(0.7, `rgba(255,240,255,${0.85 * shell})`)
        g.addColorStop(1, 'rgba(255,200,255,0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.ellipse(P.x, P.y, 62 * k * pulse, 78 * k * pulse, 0, 0, Math.PI * 2)
        ctx.fill()
      }

      // the burst: a white flash, shards and a rainbow ring
      const after = phase(t, burst, 1)
      if (after > 0) {
        ctx.fillStyle = `rgba(255,255,255,${Math.max(0, 0.9 - after * 3)})`
        ctx.fillRect(0, 0, w, h)
        for (const shard of shards) {
          const r = ease(after) * 170 * shard.v
          ctx.fillStyle = `rgba(255,255,255,${1 - after})`
          ctx.beginPath()
          ctx.arc(P.x + Math.cos(shard.a) * r, P.y + Math.sin(shard.a) * r * 0.7, shard.r * (1 - after * 0.6), 0, Math.PI * 2)
          ctx.fill()
        }
        RAINBOW.forEach((color, i) => {
          ctx.strokeStyle = color
          ctx.globalAlpha = 1 - after
          ctx.lineWidth = 3
          ctx.beginPath()
          ctx.ellipse(P.x, P.y, 30 + ease(after) * 160 + i * 5, (30 + ease(after) * 160 + i * 5) * 0.6, 0, 0, Math.PI * 2)
          ctx.stroke()
        })
        ctx.globalAlpha = 1
        // the Mega symbol pops up above it
        const pop = ease(phase(t, burst + 0.02, burst + 0.18))
        megaSymbol(ctx, P.x, P.y - 95 * k, 18 * k * (0.4 + 0.6 * pop), pop * (1 - phase(t, 0.88, 1)))
      }

      if (t < 1) frame = requestAnimationFrame(tick)
      else ctx.clearRect(0, 0, w, h)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playKey])

  return <canvas ref={canvas} className="zmove-fx mega-fx" aria-hidden="true" />
}
