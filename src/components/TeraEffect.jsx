import { useEffect, useRef } from 'react'

import { STELLAR_RAINBOW, TERA_COLORS } from '../lib/tera.js'
import { TERA_CROWNS } from './teraCrowns.js'
import './ZMoveEffect.css'

// Terastallization (about 2.6 seconds) over the battle field: the Tera Orb's light gathers into
// crystal shards around your partner, they close into a crystal shell — and it shatters (at
// TERA_BURST) into glittering pieces, revealing it Terastallized: crystal, with its Tera Jewel.

export const TERA_DURATION = 2600
export const TERA_BURST = 1600

const clamp01 = (t) => Math.max(0, Math.min(1, t))
const phase = (t, from, to) => clamp01((t - from) / (to - from))
const ease = (t) => 1 - (1 - t) ** 3
const rand = (a, b) => a + Math.random() * (b - a)

function shard(ctx, x, y, r, a, fill, alpha) {
  if (alpha <= 0) return
  ctx.save()
  ctx.globalAlpha = Math.min(1, alpha)
  ctx.translate(x, y)
  ctx.rotate(a)
  ctx.fillStyle = fill
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(0, -r * 1.5)
  ctx.lineTo(r * 0.7, 0)
  ctx.lineTo(0, r * 1.5)
  ctx.lineTo(-r * 0.7, 0)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

/** Plays once per `playKey`, in the Tera Type's colours (`type`). */
export default function TeraEffect({ playKey, type = 'stellar' }) {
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
        ? { x: sprite.left - box.left + sprite.width / 2, y: Math.min(h - 30, sprite.top - box.top + sprite.height * 0.5) }
        : { x: w / 2 - 90 * (h / 300), y: 210 * (h / 300) }
    const R = Math.max(36, Math.min(80, (sprite?.height ?? 60) * 0.7))
    const colors = type === 'stellar' ? STELLAR_RAINBOW : [TERA_COLORS[type]?.[0] ?? '#7fd8ff', TERA_COLORS[type]?.[1] ?? '#fff']
    const shards = Array.from({ length: 30 }, (_, i) => ({
      a: rand(0, Math.PI * 2),
      d: rand(90, 170),
      r: rand(4, 9),
      spin: rand(-6, 6),
      color: colors[i % colors.length],
      v: rand(60, 180),
    }))
    const start = performance.now()
    let frame = 0
    const tick = (now) => {
      const ms = now - start
      const t = Math.min(1, ms / TERA_DURATION)
      const burst = TERA_BURST / TERA_DURATION
      ctx.clearRect(0, 0, w, h)
      // the light dims, with a glow around your partner
      const dim = ease(phase(t, 0, 0.1)) * (1 - phase(t, burst, 1))
      ctx.fillStyle = `rgba(10, 20, 40, ${0.45 * dim})`
      ctx.fillRect(0, 0, w, h)
      // shards fly in and gather into a crystal shell
      const gather = ease(phase(t, 0.05, burst - 0.1))
      if (t < burst) {
        for (const s of shards) {
          const d = s.d * (1 - gather) + R * gather
          const a = s.a + gather * 2
          shard(ctx, P.x + Math.cos(a) * d, P.y + Math.sin(a) * d * 0.9, s.r, a + s.spin * (1 - gather), s.color, Math.min(1, t * 6))
        }
        // the crystal shell closes
        const shell = phase(t, burst - 0.25, burst)
        if (shell > 0) {
          ctx.save()
          ctx.globalAlpha = shell * 0.85
          const g = ctx.createLinearGradient(P.x - R, P.y - R, P.x + R, P.y + R)
          colors.forEach((c, i) => g.addColorStop(i / Math.max(1, colors.length - 1), c))
          ctx.fillStyle = g
          ctx.strokeStyle = 'rgba(255,255,255,0.95)'
          ctx.lineWidth = 2
          ctx.beginPath()
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2 - Math.PI / 2
            ctx.lineTo(P.x + Math.cos(a) * R, P.y + Math.sin(a) * R * 1.1)
          }
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
          ctx.beginPath()
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2 - Math.PI / 2
            ctx.moveTo(P.x, P.y)
            ctx.lineTo(P.x + Math.cos(a) * R, P.y + Math.sin(a) * R * 1.1)
          }
          ctx.stroke()
          ctx.restore()
        }
      }
      // it shatters into glittering pieces
      const pop = phase(t, burst, Math.min(1, burst + 0.35))
      if (pop > 0 && pop < 1) {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.8 * (1 - pop)})`
        ctx.fillRect(0, 0, w, h)
        for (const s of shards) {
          const d = R + s.v * ease(pop)
          shard(ctx, P.x + Math.cos(s.a) * d, P.y + Math.sin(s.a) * d + pop * pop * 40, s.r, s.a + pop * s.spin, s.color, 1 - pop)
        }
      }
      if (t < 1) frame = requestAnimationFrame(tick)
      else ctx.clearRect(0, 0, w, h)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playKey, type])

  return <canvas ref={canvas} className="zmove-fx" aria-hidden="true" />
}

/**
 * While Terastallized: crystal glints sweep across your partner and its Tera Jewel crown floats
 * above its head, in its Tera Type's colours (follows the sprite as it moves).
 */
export function TeraAura({ type = 'stellar' }) {
  const canvas = useRef(null)
  useEffect(() => {
    const el = canvas.current
    if (!el) return undefined
    const ctx = el.getContext('2d')
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const colors = type === 'stellar' ? STELLAR_RAINBOW : [TERA_COLORS[type]?.[0] ?? '#7fd8ff', TERA_COLORS[type]?.[1] ?? '#fff']
    // its type's Tera Jewel crown (a picture), or the rainbow jewel (Stellar)
    const crown = TERA_CROWNS[type] ? new Image() : null
    if (crown) crown.src = TERA_CROWNS[type]
    const off = document.createElement('canvas')
    let w = 0
    let h = 0
    let frame = 0
    const tick = (now) => {
      const rect = el.getBoundingClientRect()
      if (rect.width !== w || rect.height !== h) {
        w = rect.width
        h = rect.height
        el.width = w * dpr
        el.height = h * dpr
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      }
      ctx.clearRect(0, 0, w, h)
      const sprite = el.parentElement?.querySelector('.field__partner:not(.is-fainted)')
      const s = sprite?.getBoundingClientRect()
      if (s?.width) {
        const x = s.left - rect.left
        const y = s.top - rect.top
        // a glint sweeping across it (only over the Pokémon itself: its picture is the mask)
        if (sprite.complete && sprite.naturalWidth) {
          const k = (now % 1800) / 1800
          off.width = Math.ceil(s.width)
          off.height = Math.ceil(s.height)
          const o = off.getContext('2d')
          o.imageSmoothingEnabled = false
          o.clearRect(0, 0, off.width, off.height)
          o.drawImage(sprite, 0, 0, off.width, off.height)
          o.globalCompositeOperation = 'source-in'
          const gx = -s.width * 0.5 + k * s.width * 2
          const g = o.createLinearGradient(gx - 30, 0, gx + 30, s.height)
          g.addColorStop(0, 'rgba(255,255,255,0)')
          g.addColorStop(0.5, 'rgba(255,255,255,0.55)')
          g.addColorStop(1, 'rgba(255,255,255,0)')
          o.fillStyle = g
          o.fillRect(0, 0, off.width, off.height)
          o.globalCompositeOperation = 'source-over'
          ctx.drawImage(off, x, y, s.width, s.height)
        }
        // the Tera Jewel crown above its head
        const cx = x + s.width / 2
        const bob = Math.sin(now / 400) * 3
        if (crown?.complete && crown.naturalWidth) {
          const ch = Math.max(30, Math.min(54, s.height * 0.42))
          const cw = (crown.naturalWidth / crown.naturalHeight) * ch
          const top = Math.max(2, y + s.height * 0.1 - ch * 0.85 + bob)
          ctx.save()
          ctx.shadowColor = type === 'stellar' ? '#33d1ad' : colors[0]
          ctx.shadowBlur = 10
          ctx.drawImage(crown, cx - cw / 2, top, cw, ch)
          ctx.restore()
          frame = requestAnimationFrame(tick)
          return
        }
        const cy = Math.max(14, y + s.height * 0.12 - 6 + bob)
        const size = 13
        const grad = ctx.createLinearGradient(cx - size, cy - size, cx + size, cy + size)
        colors.forEach((c, i) => grad.addColorStop(i / Math.max(1, colors.length - 1), c))
        ctx.fillStyle = grad
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(cx - size, cy + size * 0.5)
        ctx.lineTo(cx - size * 1.1, cy - size * 0.6)
        ctx.lineTo(cx - size * 0.45, cy - size * 0.05)
        ctx.lineTo(cx, cy - size * 1.1)
        ctx.lineTo(cx + size * 0.45, cy - size * 0.05)
        ctx.lineTo(cx + size * 1.1, cy - size * 0.6)
        ctx.lineTo(cx + size, cy + size * 0.5)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
        // a twinkle on the crown
        const tw = Math.abs(Math.sin(now / 300))
        ctx.fillStyle = `rgba(255,255,255,${tw})`
        ctx.beginPath()
        ctx.arc(cx, cy - size * 0.2, 2 + tw * 1.5, 0, Math.PI * 2)
        ctx.fill()
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [type])
  return <canvas ref={canvas} className="zmove-fx tera-aura" aria-hidden="true" />
}
