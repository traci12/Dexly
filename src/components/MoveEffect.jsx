import { useEffect, useRef } from 'react'

import { moveStyle } from '../lib/moveFx.js'
import './ZMoveEffect.css'

// A move's animation, drawn on a canvas over the battle field: it travels from the Pokémon using
// it to its target (a lunge, a ball, a beam, a stream of flames or leaves, a bolt, things falling
// from the sky or bursting from the ground, sound waves…) and lands with an impact (a burst, a
// fist, a foot, claw marks, jaws, a quake…). Status moves glow on the user or sap the target.
// See lib/moveFx.js for how a move's look is chosen.

const rand = (a, b) => a + Math.random() * (b - a)
const ease = (t) => 1 - (1 - t) ** 3
const clamp01 = (t) => Math.max(0, Math.min(1, t))
const between = (t, from, to) => clamp01((t - from) / (to - from))
const mix = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k })

function glow(ctx, x, y, r, inner, outer, alpha = 1) {
  if (alpha <= 0) return
  const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, r))
  g.addColorStop(0, inner)
  g.addColorStop(1, outer)
  ctx.globalAlpha = Math.min(1, alpha)
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, Math.max(1, r), 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
}

// a colour with alpha, from #rrggbb
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`

function zigzag(ctx, a, b, spread) {
  ctx.beginPath()
  ctx.moveTo(a.x, a.y)
  for (let i = 1; i < 7; i++) {
    const p = mix(a, b, i / 7)
    ctx.lineTo(p.x + rand(-spread, spread), p.y + rand(-spread, spread))
  }
  ctx.lineTo(b.x, b.y)
  ctx.stroke()
}

// one particle of the move's kind
function bit(ctx, kind, x, y, r, angle, colors, alpha = 1) {
  if (alpha <= 0) return
  ctx.save()
  ctx.globalAlpha = Math.min(1, alpha)
  ctx.translate(x, y)
  ctx.rotate(angle)
  const [main, light, dark] = colors
  switch (kind) {
    case 'flame': {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r)
      g.addColorStop(0, light)
      g.addColorStop(0.5, main)
      g.addColorStop(1, rgba(dark, 0))
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.fill()
      break
    }
    case 'drop':
      ctx.fillStyle = main
      ctx.beginPath()
      ctx.ellipse(0, 0, r * 0.7, r, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = light
      ctx.beginPath()
      ctx.arc(-r * 0.25, -r * 0.3, r * 0.25, 0, Math.PI * 2)
      ctx.fill()
      break
    case 'leaf':
      ctx.fillStyle = main
      ctx.beginPath()
      ctx.ellipse(0, 0, r * 1.2, r * 0.5, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = dark
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(-r * 1.1, 0)
      ctx.lineTo(r * 1.1, 0)
      ctx.stroke()
      break
    case 'shard':
      ctx.fillStyle = light
      ctx.strokeStyle = dark
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(0, -r * 1.3)
      ctx.lineTo(r * 0.6, 0)
      ctx.lineTo(0, r * 1.3)
      ctx.lineTo(-r * 0.6, 0)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      break
    case 'spark':
      ctx.strokeStyle = main
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(-r, -r * 0.4)
      ctx.lineTo(0, r * 0.3)
      ctx.lineTo(-r * 0.2, -r * 0.3)
      ctx.lineTo(r, r * 0.4)
      ctx.stroke()
      break
    case 'wind':
      ctx.strokeStyle = light
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(0, 0, r * 1.4, -0.6, 1.4)
      ctx.stroke()
      break
    case 'note':
      ctx.fillStyle = dark
      ctx.beginPath()
      ctx.ellipse(0, r * 0.6, r * 0.55, r * 0.4, -0.4, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillRect(r * 0.4, -r, r * 0.18, r * 1.6)
      ctx.fillRect(r * 0.4, -r, r * 0.7, r * 0.22)
      break
    case 'star': {
      ctx.fillStyle = light
      ctx.beginPath()
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        const rr = i % 2 ? r * 0.4 : r
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
      }
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = main
      ctx.lineWidth = 1
      ctx.stroke()
      break
    }
    default: {
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 0, 0, 0, r)
      g.addColorStop(0, light)
      g.addColorStop(1, main)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}

// ---------- the move travels ----------

function travel(ctx, t, s, st, U, T) {
  const k = clamp01(t / s.strike) // 0 → 1 until it lands
  const [main, light] = s.colors
  switch (s.travel) {
    case 'orb': {
      if (k >= 1) return
      const p = mix(U, T, ease(k))
      p.y -= Math.sin(k * Math.PI) * 30
      for (let i = 1; i <= 4; i++) {
        const q = mix(U, T, ease(Math.max(0, k - i * 0.05)))
        q.y -= Math.sin(Math.max(0, k - i * 0.05) * Math.PI) * 30
        glow(ctx, q.x, q.y, 14 - i * 2, light, rgba(main, 0), 0.5 - i * 0.1)
      }
      glow(ctx, p.x, p.y, 26, 'rgba(255,255,255,0.9)', rgba(main, 0), 0.9)
      bit(ctx, s.bit === 'leaf' || s.bit === 'shard' ? s.bit : 'ball', p.x, p.y, 11, k * 12, s.colors)
      break
    }
    case 'beam': {
      const grow = ease(clamp01(k * 1.4))
      const fade = 1 - between(t, s.strike + 100, s.length)
      if (fade <= 0) return
      const end = mix(U, T, grow)
      ctx.lineCap = 'round'
      ctx.strokeStyle = rgba(main, 0.55 * fade)
      ctx.lineWidth = 22 + Math.sin(t / 25) * 3
      ctx.beginPath()
      ctx.moveTo(U.x, U.y)
      ctx.lineTo(end.x, end.y)
      ctx.stroke()
      ctx.strokeStyle = rgba(light, 0.95 * fade)
      ctx.lineWidth = 8
      ctx.stroke()
      ctx.strokeStyle = `rgba(255,255,255,${fade})`
      ctx.lineWidth = 3
      ctx.stroke()
      glow(ctx, U.x, U.y, 24, 'rgba(255,255,255,1)', rgba(main, 0), fade)
      break
    }
    case 'stream': {
      // particles pour from the user to the target
      for (const p of st.stream) {
        const local = (t - p.d) / s.strike
        if (local < 0 || local > 1.15) continue
        const q = mix(U, T, ease(Math.min(1, local)))
        q.x += Math.sin(local * 9 + p.o) * p.wave
        q.y += Math.cos(local * 7 + p.o) * p.wave * 0.6
        bit(ctx, s.bit, q.x, q.y, p.r * (0.7 + local * 0.9), p.o + local * 6, s.colors, 1 - Math.max(0, local - 0.9) * 4)
      }
      break
    }
    case 'bolt': {
      if (t > s.strike + 160) return
      ctx.lineJoin = 'round'
      const reach = mix(U, T, ease(clamp01(k * 1.2)))
      ctx.strokeStyle = rgba(main, 0.9)
      ctx.lineWidth = 6
      zigzag(ctx, U, reach, 14)
      ctx.strokeStyle = 'rgba(255,255,255,0.95)'
      ctx.lineWidth = 2
      zigzag(ctx, U, reach, 10)
      glow(ctx, U.x, U.y, 22, rgba(light, 1), rgba(main, 0), 0.8)
      break
    }
    case 'rain': {
      // things fall from the sky onto the target
      for (const p of st.rain) {
        const local = (t - p.d) / (s.strike * 0.7)
        if (local < 0 || local > 1.1) continue
        const x = T.x + p.dx
        const y = -20 + (T.y + p.dy + 20) * ease(Math.min(1, local))
        if (s.type === 'electric') {
          ctx.strokeStyle = rgba(main, 1 - Math.max(0, local - 0.8) * 4)
          ctx.lineWidth = 4
          zigzag(ctx, { x, y: -10 }, { x, y }, 10)
        } else bit(ctx, s.bit === 'star' ? 'ball' : s.bit, x, y, p.r, p.o, s.colors, 1 - Math.max(0, local - 0.95) * 6)
      }
      break
    }
    case 'rise': {
      // the ground erupts under the target
      if (k < 0.3) return
      const kk = between(t, s.strike * 0.3, s.strike)
      const fade = 1 - between(t, s.strike + 150, s.length)
      for (const p of st.rise) {
        const x = T.x + p.dx
        const base = T.y + 34
        const top = base - p.r * 3.4 * ease(kk)
        bit(ctx, ['flame', 'drop', 'leaf'].includes(s.bit) ? s.bit : 'shard', x, top, p.r, 0, s.colors, fade)
      }
      break
    }
    case 'rings': {
      // waves roll out from the user
      for (let i = 0; i < 4; i++) {
        const local = (t - i * 90) / s.strike
        if (local < 0 || local > 1.2) continue
        const c = mix(U, T, Math.min(1, local))
        ctx.strokeStyle = rgba(i % 2 ? light : main, 0.9 * (1 - Math.max(0, local - 0.85) * 3))
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.ellipse(c.x, c.y, 10 + local * 26, 14 + local * 34, Math.atan2(T.y - U.y, T.x - U.x), -1.1, 1.1)
        ctx.stroke()
        if (s.bit === 'note') bit(ctx, 'note', c.x + 12, c.y - 18 - i * 4, 7, 0, s.colors, 1 - Math.max(0, local - 0.8) * 4)
      }
      break
    }
    case 'self': {
      // an aura rises around the user
      const fade = 1 - between(t, s.length - 250, s.length)
      const heal = s.impact === 'heal'
      glow(ctx, U.x, U.y, 40 + 14 * Math.sin(t / 60), heal ? 'rgba(200,255,200,0.8)' : rgba(light, 0.85), heal ? 'rgba(80,220,120,0)' : rgba(main, 0), fade)
      for (const p of st.rise) {
        const local = ((t / s.length) * 1.6 + p.o) % 1
        bit(ctx, heal ? 'star' : s.bit, U.x + p.dx * 0.8, U.y + 36 - local * 80, p.r * 0.7, 0, heal ? ['#4fd36a', '#e8ffe8', '#1f8a3a'] : s.colors, fade * (1 - local))
      }
      break
    }
    case 'drain': {
      // hits the target, then orbs of energy float back to the user
      if (t < s.strike) {
        glow(ctx, T.x, T.y, 30 * ease(k), rgba(light, 1), rgba(main, 0), 0.8)
        return
      }
      for (const p of st.stream) {
        const local = (t - s.strike - p.d * 0.6) / (s.length - s.strike - 80)
        if (local < 0 || local > 1) continue
        const q = mix(T, U, ease(local))
        q.y -= Math.sin(local * Math.PI) * 40 * p.wave * 0.1
        glow(ctx, q.x, q.y, 9, 'rgba(230,255,200,1)', 'rgba(90,220,90,0)', 1 - local * 0.5)
      }
      break
    }
    default:
  }
}

// ---------- the move lands ----------

function impact(ctx, t, s, st, U, T) {
  const at = s.strike
  const k = between(t, at, Math.min(s.length, at + 420))
  if (t < at || k >= 1) return
  const [main, light, dark] = s.colors
  const fade = 1 - k
  switch (s.impact) {
    case 'fist':
    case 'foot': {
      glow(ctx, T.x, T.y, 40 + 30 * k, 'rgba(255,255,255,1)', rgba(main, 0), fade)
      ctx.save()
      ctx.translate(T.x, T.y)
      ctx.scale(1.4 - k * 0.5, 1.4 - k * 0.5)
      ctx.globalAlpha = fade
      ctx.fillStyle = light
      ctx.strokeStyle = dark
      ctx.lineWidth = 2
      if (s.impact === 'fist') {
        ctx.beginPath()
        ctx.roundRect(-14, -12, 28, 24, 7)
        ctx.fill()
        ctx.stroke()
        for (let i = 0; i < 3; i++) {
          ctx.beginPath()
          ctx.moveTo(-14 + 7 * (i + 1), -12)
          ctx.lineTo(-14 + 7 * (i + 1), 0)
          ctx.stroke()
        }
      } else {
        ctx.beginPath()
        ctx.ellipse(0, 0, 10, 17, 0.4, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      }
      ctx.restore()
      starLines(ctx, T, k, light)
      break
    }
    case 'slash': {
      ctx.lineCap = 'round'
      for (let i = 0; i < 3; i++) {
        const draw = clamp01(k * 3 - i * 0.35)
        const a = { x: T.x - 30 + i * 14, y: T.y - 34 }
        const b = { x: T.x - 6 + i * 14, y: T.y + 30 }
        const e = mix(a, b, ease(draw))
        ctx.strokeStyle = rgba(main, fade)
        ctx.lineWidth = 7
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(e.x, e.y)
        ctx.stroke()
        ctx.strokeStyle = `rgba(255,255,255,${fade})`
        ctx.lineWidth = 2.5
        ctx.stroke()
      }
      break
    }
    case 'bite': {
      const close = ease(clamp01(k * 2.2))
      ctx.fillStyle = `rgba(255,255,255,${fade})`
      ctx.strokeStyle = rgba(dark, fade)
      ctx.lineWidth = 1.5
      for (const dir of [-1, 1]) {
        const y = T.y + dir * (34 - close * 26)
        for (let i = 0; i < 5; i++) {
          const x = T.x - 26 + i * 13
          ctx.beginPath()
          ctx.moveTo(x - 6, y)
          ctx.lineTo(x + 6, y)
          ctx.lineTo(x, y - dir * 14)
          ctx.closePath()
          ctx.fill()
          ctx.stroke()
        }
      }
      if (close > 0.9) starLines(ctx, T, k, light)
      break
    }
    case 'multi': {
      for (let i = 0; i < Math.min(5, s.hits); i++) {
        const kk = between(t, at + i * 160, at + i * 160 + 300)
        if (kk <= 0 || kk >= 1) continue
        const p = st.spots[i]
        glow(ctx, T.x + p.dx, T.y + p.dy, 18 + 20 * kk, 'rgba(255,255,255,1)', rgba(main, 0), 1 - kk)
        bit(ctx, 'star', T.x + p.dx, T.y + p.dy, 10 * (1 - kk * 0.5), kk, s.colors, 1 - kk)
      }
      break
    }
    case 'quake': {
      ctx.strokeStyle = rgba(dark, fade)
      ctx.lineWidth = 3
      for (const c of st.cracks) {
        ctx.beginPath()
        ctx.moveTo(T.x, T.y + 34)
        ctx.lineTo(T.x + c.dx * ease(k), T.y + 34 + c.dy * ease(k))
        ctx.stroke()
      }
      for (const p of st.burst) bit(ctx, 'ball', T.x + Math.cos(p.a) * p.v * k, T.y + 30 - Math.abs(Math.sin(p.a)) * p.v * k, 4, 0, s.colors, fade)
      break
    }
    case 'sparkle': {
      for (const p of st.burst) {
        const tw = Math.abs(Math.sin(t / 40 + p.a * 5))
        bit(ctx, 'star', T.x + Math.cos(p.a) * p.v * 0.5 * ease(k), T.y + Math.sin(p.a) * p.v * 0.5 * ease(k), 4 + tw * 5, 0, s.colors, fade)
      }
      glow(ctx, T.x, T.y, 50, 'rgba(255,255,255,0.9)', rgba(main, 0), fade)
      break
    }
    case 'up':
    case 'down': {
      // arrows rise from the user or sink on the target
      const up = s.impact === 'up'
      const C = up ? U : T
      ctx.fillStyle = up ? rgba(light, fade) : rgba('#5a74ff', fade)
      ctx.strokeStyle = up ? rgba(main, fade) : rgba('#1e2a8a', fade)
      ctx.lineWidth = 1.5
      for (let i = 0; i < 4; i++) {
        const x = C.x - 30 + i * 20
        const y = C.y + (up ? 20 - k * 50 : -30 + k * 50) + (i % 2) * 10
        ctx.beginPath()
        const d = up ? -1 : 1
        ctx.moveTo(x, y + d * 10)
        ctx.lineTo(x - 7, y)
        ctx.lineTo(x - 3, y)
        ctx.lineTo(x - 3, y - d * 10)
        ctx.lineTo(x + 3, y - d * 10)
        ctx.lineTo(x + 3, y)
        ctx.lineTo(x + 7, y)
        ctx.closePath()
        ctx.fill()
        ctx.stroke()
      }
      break
    }
    case 'heal': {
      ctx.fillStyle = `rgba(80,220,120,${fade})`
      for (let i = 0; i < 4; i++) {
        const x = U.x - 26 + i * 18
        const y = U.y + 10 - k * 46 - (i % 2) * 12
        ctx.fillRect(x - 2.5, y - 8, 5, 16)
        ctx.fillRect(x - 8, y - 2.5, 16, 5)
      }
      break
    }
    case 'none':
      break
    default: {
      // a burst of the move's type
      glow(ctx, T.x, T.y, 30 + 46 * ease(k), 'rgba(255,255,255,1)', rgba(main, 0), fade)
      for (const p of st.burst) bit(ctx, s.bit, T.x + Math.cos(p.a) * p.v * ease(k), T.y + Math.sin(p.a) * p.v * ease(k), p.r, p.a, s.colors, fade)
    }
  }
}

function starLines(ctx, T, k, color) {
  ctx.strokeStyle = color
  ctx.globalAlpha = 1 - k
  ctx.lineWidth = 3
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + 0.3
    ctx.beginPath()
    ctx.moveTo(T.x + Math.cos(a) * (20 + 30 * k), T.y + Math.sin(a) * (20 + 30 * k))
    ctx.lineTo(T.x + Math.cos(a) * (34 + 44 * k), T.y + Math.sin(a) * (34 + 44 * k))
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}

// particles made once per animation
function setup(s) {
  const n = (count, make) => Array.from({ length: count }, make)
  return {
    stream: n(28, () => ({ d: rand(0, s.strike * 0.55), r: rand(6, 11), o: rand(0, 6), wave: rand(2, 12) })),
    rain: n(9, () => ({ d: rand(0, s.strike * 0.3), dx: rand(-40, 40), dy: rand(-14, 20), r: rand(6, 11), o: rand(0, 6) })),
    rise: n(7, (_, i) => ({ dx: -42 + i * 14 + rand(-4, 4), r: rand(7, 12), o: rand(0, 1) })),
    burst: n(14, () => ({ a: rand(0, Math.PI * 2), v: rand(30, 70), r: rand(4, 8) })),
    spots: n(5, () => ({ dx: rand(-26, 26), dy: rand(-26, 20) })),
    cracks: n(5, () => ({ dx: rand(-70, 70), dy: rand(-4, 14) })),
  }
}

// where a Pokémon's sprite is, in the canvas: the middle of its picture
function spot(field, selector, fallback) {
  const el = field?.querySelector(selector)
  if (!el) return fallback
  const f = field.getBoundingClientRect()
  const r = el.getBoundingClientRect()
  if (!r.width) return fallback
  return { x: Math.min(f.width - 10, Math.max(10, r.left - f.left + r.width / 2)), y: Math.min(f.height - 10, Math.max(30, r.top - f.top + r.height * 0.55)) }
}

/**
 * Plays a move's animation once (re-plays when `playKey` changes). `anim` comes from the battle
 * event; `by` is 'partner' or 'wild' (who uses it).
 */
export default function MoveEffect({ anim, by, playKey }) {
  const canvas = useRef(null)

  useEffect(() => {
    const el = canvas.current
    if (!el || !anim) return undefined
    const s = moveStyle(anim)
    const rect = el.getBoundingClientRect()
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    el.width = rect.width * dpr
    el.height = rect.height * dpr
    const ctx = el.getContext('2d')
    ctx.scale(dpr, dpr)
    const w = rect.width
    const h = rect.height
    const k = h / 300
    const field = el.parentElement
    const partner = spot(field, '.field__partner', { x: w / 2 - 90 * k, y: 215 * k })
    const wild = spot(field, '.field__wild', { x: w / 2 + 90 * k, y: 118 * k })
    const [U, T] = by === 'partner' ? [partner, wild] : [wild, partner]
    const st = setup(s)
    const start = performance.now()
    let frame = 0
    const tick = (now) => {
      const t = now - start
      ctx.clearRect(0, 0, w, h)
      travel(ctx, t, s, st, U, T)
      impact(ctx, t, s, st, U, T)
      if (t < s.length) frame = requestAnimationFrame(tick)
      else ctx.clearRect(0, 0, w, h)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [anim, by, playKey])

  return <canvas ref={canvas} className="zmove-fx move-fx" data-move={anim?.id} aria-hidden="true" />
}
