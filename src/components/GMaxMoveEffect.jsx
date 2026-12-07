import { useEffect, useRef } from 'react'

import { TYPE_COLORS } from '../lib/moveFx.js'
import './ZMoveEffect.css'

// Max Moves and G-Max Moves (about 2 seconds): the Gigantamax Pokémon flares with red Dynamax
// energy, a red-pink Max energy vortex opens above the target, and the move comes down as
// something huge — each G-Max Move its own (G-Max Wildfire: a ring of fire pillars; Gold Rush:
// a shower of coins; Chi Strike: giant fists; Volt Crash: a lightning storm; Hydrosnipe: a giant
// water beam…), each Max Move its type's. Max Guard: a shimmering dome around the user.

export const MAX_STRIKE = 1100 // ms: when the move lands
export const MAX_LENGTH = 2000

const rand = (a, b) => a + Math.random() * (b - a)
const clamp01 = (t) => Math.max(0, Math.min(1, t))
const phase = (t, from, to) => clamp01((t - from) / (to - from))
const ease = (t) => 1 - (1 - t) ** 3
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${Math.max(0, Math.min(1, a))})`

// how each G-Max Move looks: [motif, colours [main, light, dark], particle]
const GMAX_LOOK = {
  wildfire: ['pillars', ['#ff6a00', '#ffe066', '#b31d00'], 'flame'],
  vinelash: ['vines', ['#3fbf3f', '#b8f58a', '#1d6b25'], 'leaf'],
  cannonade: ['rain', ['#2f80ff', '#bfe3ff', '#123f99'], 'cannon'],
  befuddle: ['gas', ['#ffd84d', '#ff9de6', '#8a5cff'], 'powder'],
  voltcrash: ['bolts', ['#ffe033', '#fffbd0', '#c79a00'], 'spark'],
  goldrush: ['rain', ['#ffcc33', '#fff3b0', '#b8860b'], 'coin'],
  chistrike: ['fists', ['#ff7a3d', '#ffd2a8', '#9a2b10'], 'fist'],
  terror: ['gas', ['#5a2d8f', '#c9a8ff', '#1c0b33'], 'eye'],
  foamburst: ['orbs', ['#7fd3ff', '#ffffff', '#2a8ac8'], 'bubble'],
  resonance: ['rings', ['#7affd8', '#e0fff8', '#7a8cff'], 'aurora'],
  cuddle: ['rain', ['#ff9ad1', '#ffe3f2', '#c23d86'], 'heart'],
  replenish: ['rain', ['#ff5a5a', '#ffd6a8', '#2f8a2f'], 'berry'],
  malodor: ['gas', ['#8fbf2f', '#d8f08a', '#5e2f7a'], 'cloud'],
  meltdown: ['pillars', ['#c0c8d8', '#ffffff', '#ff7a2a'], 'molten'],
  drumsolo: ['rings', ['#4caf50', '#d4ffb0', '#6b3f1f'], 'root'],
  fireball: ['orbs', ['#ff5a1a', '#fff07a', '#a8150a'], 'fireball'],
  hydrosnipe: ['beam', ['#2f9dff', '#e6f6ff', '#0f4fa8'], 'drop'],
  windrage: ['vortex', ['#d8e6ff', '#ffffff', '#6a7ab8'], 'wind'],
  gravitas: ['rings', ['#c05aff', '#f2d8ff', '#4a1a80'], 'press'],
  stonesurge: ['pillars', ['#3b8cff', '#cfe8ff', '#7a6040'], 'rock'],
  volcalith: ['rain', ['#9a7a50', '#ffb347', '#4a3420'], 'rock'],
  tartness: ['rain', ['#c8e03a', '#f3ffb0', '#6a8a10'], 'acid'],
  sweetness: ['rain', ['#ffd36b', '#fff4c8', '#ff8a3d'], 'nectar'],
  sandblast: ['vortex', ['#e0b860', '#fff0c0', '#8a6a2a'], 'sand'],
  stunshock: ['bolts', ['#c06bff', '#ffe066', '#4a1a8a'], 'spark'],
  centiferno: ['vortex', ['#ff6a1a', '#ffe066', '#a8150a'], 'flame'],
  smite: ['pillars', ['#ff7ad8', '#ffe6f8', '#a83a8a'], 'star'],
  snooze: ['gas', ['#3a2d5a', '#b8a8e0', '#140c26'], 'zzz'],
  finale: ['rain', ['#fff0f5', '#ffffff', '#ff9ad1'], 'cream'],
  steelsurge: ['pillars', ['#9aa8b8', '#f4f8fc', '#4a5868'], 'spike'],
  depletion: ['beam', ['#8a5cff', '#e0d4ff', '#ff3a6a'], 'star'],
  oneblow: ['fists', ['#3a2d40', '#c8b8d8', '#120a18'], 'bigfist'],
  rapidflow: ['fists', ['#2f9dff', '#d8f0ff', '#0f4fa8'], 'fist'],
}

// a Max Move's look by its type
const TYPE_MOTIF = {
  normal: ['pillars', 'star'],
  fire: ['pillars', 'flame'],
  water: ['pillars', 'drop'],
  grass: ['vines', 'leaf'],
  electric: ['bolts', 'spark'],
  ice: ['pillars', 'shard'],
  fighting: ['fists', 'fist'],
  poison: ['gas', 'cloud'],
  ground: ['pillars', 'rock'],
  flying: ['vortex', 'wind'],
  psychic: ['rings', 'press'],
  bug: ['gas', 'powder'],
  rock: ['rain', 'rock'],
  ghost: ['gas', 'eye'],
  dragon: ['beam', 'star'],
  dark: ['gas', 'cloud'],
  steel: ['pillars', 'spike'],
  fairy: ['rain', 'star'],
}

/** The look of a Max Move from its battle anim ({ id, type, gmaxFx }). */
function maxLook(anim) {
  if (anim.id === 'max-guard') return { motif: 'shield', colors: ['#ff4d8a', '#ffe0ec', '#a3124a'], bit: 'star' }
  if (anim.gmaxFx && GMAX_LOOK[anim.gmaxFx]) {
    const [motif, colors, bit] = GMAX_LOOK[anim.gmaxFx]
    return { motif, colors, bit, gmax: true, fx: anim.gmaxFx }
  }
  const [motif, bit] = TYPE_MOTIF[anim.type] ?? TYPE_MOTIF.normal
  return { motif, colors: TYPE_COLORS[anim.type] ?? TYPE_COLORS.normal, bit }
}

// one particle
function bit(ctx, kind, x, y, r, a, colors, alpha) {
  if (alpha <= 0) return
  const [main, light, dark] = colors
  ctx.save()
  ctx.globalAlpha = Math.min(1, alpha)
  ctx.translate(x, y)
  ctx.rotate(a)
  switch (kind) {
    case 'coin':
      ctx.fillStyle = main
      ctx.strokeStyle = dark
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.ellipse(0, 0, r, r * Math.abs(Math.cos(a * 3)) + 2, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      break
    case 'heart':
      ctx.fillStyle = main
      ctx.beginPath()
      ctx.moveTo(0, r * 0.8)
      ctx.bezierCurveTo(-r * 1.4, -r * 0.3, -r * 0.5, -r * 1.2, 0, -r * 0.4)
      ctx.bezierCurveTo(r * 0.5, -r * 1.2, r * 1.4, -r * 0.3, 0, r * 0.8)
      ctx.fill()
      break
    case 'berry':
      ctx.fillStyle = main
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = dark
      ctx.fillRect(-1.5, -r - 5, 3, 6)
      break
    case 'zzz':
      ctx.fillStyle = light
      ctx.font = `900 ${r * 2.4}px 'Lilita One', system-ui, sans-serif`
      ctx.fillText('Z', -r * 0.7, r * 0.8)
      break
    case 'eye':
      ctx.fillStyle = 'rgba(255,255,255,0.9)'
      ctx.beginPath()
      ctx.ellipse(0, 0, r * 1.3, r * 0.6, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ff2a5a'
      ctx.beginPath()
      ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2)
      ctx.fill()
      break
    case 'rock':
    case 'spike':
    case 'shard':
      ctx.fillStyle = main
      ctx.strokeStyle = dark
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(0, -r * 1.4)
      ctx.lineTo(r * 0.8, r * 0.2)
      ctx.lineTo(r * 0.3, r)
      ctx.lineTo(-r * 0.7, r * 0.6)
      ctx.lineTo(-r * 0.8, -r * 0.2)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      break
    case 'star': {
      ctx.fillStyle = light
      ctx.beginPath()
      for (let i = 0; i < 10; i++) {
        const an = (i * Math.PI) / 5 - Math.PI / 2
        const rr = i % 2 ? r * 0.45 : r
        ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr)
      }
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = main
      ctx.lineWidth = 1.5
      ctx.stroke()
      break
    }
    case 'leaf':
      ctx.fillStyle = main
      ctx.beginPath()
      ctx.ellipse(0, 0, r * 1.3, r * 0.5, 0, 0, Math.PI * 2)
      ctx.fill()
      break
    default: {
      // flame, drop, bubble, acid, nectar, cream, cloud, powder, molten, cannon, sand, wind…
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 0, 0, 0, r)
      g.addColorStop(0, light)
      g.addColorStop(0.6, main)
      g.addColorStop(1, rgba(dark, kind === 'bubble' ? 0.2 : 0.6))
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.fill()
      if (kind === 'bubble') {
        ctx.strokeStyle = 'rgba(255,255,255,0.9)'
        ctx.lineWidth = 1.5
        ctx.stroke()
      }
    }
  }
  ctx.restore()
}

function zigzag(ctx, x1, y1, x2, y2, spread) {
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  for (let i = 1; i < 8; i++) {
    const k = i / 8
    ctx.lineTo(x1 + (x2 - x1) * k + rand(-spread, spread), y1 + (y2 - y1) * k + rand(-spread / 3, spread / 3))
  }
  ctx.lineTo(x2, y2)
  ctx.stroke()
}

// ---------- the motifs: how the move comes down on the target ----------

function motif(ctx, look, ms, st, U, T, w, h) {
  const [main, light, dark] = look.colors
  const k = phase(ms, MAX_STRIKE - 450, MAX_STRIKE) // the move arriving
  const after = phase(ms, MAX_STRIKE, MAX_LENGTH) // after it lands
  const fade = 1 - phase(ms, MAX_LENGTH - 350, MAX_LENGTH)
  switch (look.motif) {
    case 'pillars': {
      // pillars of the move's element erupt in a ring around the target
      for (const p of st.ring) {
        const rise = ease(phase(ms, MAX_STRIKE - 300 + p.d, MAX_STRIKE + 100 + p.d))
        if (rise <= 0) continue
        const x = T.x + Math.cos(p.a) * 60
        const base = T.y + 36 + Math.sin(p.a) * 16
        const top = base - (110 + p.h) * rise
        const g = ctx.createLinearGradient(0, top, 0, base)
        g.addColorStop(0, rgba(light, fade))
        g.addColorStop(0.5, rgba(main, 0.9 * fade))
        g.addColorStop(1, rgba(dark, 0.6 * fade))
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.moveTo(x - 13, base)
        ctx.quadraticCurveTo(x - 16 + Math.sin(ms / 60 + p.a) * 4, (top + base) / 2, x, top)
        ctx.quadraticCurveTo(x + 16, (top + base) / 2, x + 13, base)
        ctx.fill()
        bit(ctx, look.bit, x + rand(-6, 6), top + rand(0, 20), 6, ms / 200, look.colors, fade)
      }
      break
    }
    case 'rain': {
      for (const p of st.rain) {
        const local = (ms - (MAX_STRIKE - 500) - p.d) / 600
        if (local < 0) continue
        const y = -20 + (T.y + p.dy + 20) * ease(Math.min(1, local))
        const bounce = local > 1 ? Math.sin((local - 1) * 8) * 6 * (1 - Math.min(1, local - 1)) : 0
        bit(ctx, look.bit, T.x + p.dx * 1.6, y - Math.abs(bounce), p.r * 1.3, p.o + local * 4, look.colors, fade)
      }
      break
    }
    case 'vortex': {
      const spin = ms / 120
      const grow = ease(phase(ms, MAX_STRIKE - 500, MAX_STRIKE))
      for (let i = 0; i < 46; i++) {
        const kk = i / 46
        const y = T.y + 40 - kk * 190 * grow
        const r = (14 + kk * 70) * grow
        const a = spin + kk * 14
        bit(ctx, look.bit, T.x + Math.cos(a) * r, y + Math.sin(a) * r * 0.25, 4 + kk * 4, a, look.colors, fade * 0.9)
      }
      break
    }
    case 'beam': {
      if (k <= 0) break
      const end = { x: U.x + (T.x - U.x) * ease(k), y: U.y + (T.y - U.y) * ease(k) }
      ctx.lineCap = 'round'
      for (const [width, color] of [
        [46, rgba(main, 0.5 * fade)],
        [24, rgba(light, 0.9 * fade)],
        [8, `rgba(255,255,255,${fade})`],
      ]) {
        ctx.strokeStyle = color
        ctx.lineWidth = width + Math.sin(ms / 30) * 3
        ctx.beginPath()
        ctx.moveTo(U.x, U.y - 20)
        ctx.lineTo(end.x, end.y)
        ctx.stroke()
      }
      break
    }
    case 'orbs': {
      // a giant ball flies from the user and explodes
      if (ms < MAX_STRIKE) {
        const kk = ease(phase(ms, 350, MAX_STRIKE))
        const x = U.x + (T.x - U.x) * kk
        const y = U.y - 40 + (T.y - U.y + 40) * kk - Math.sin(kk * Math.PI) * 50
        const r = 24 + 26 * kk
        bit(ctx, look.bit === 'bubble' ? 'bubble' : 'flame', x, y, r, 0, look.colors, 1)
        if (look.bit === 'bubble') for (const p of st.rain.slice(0, 8)) bit(ctx, 'bubble', x + p.dx * 0.8, y + p.dy, 8, 0, look.colors, 0.8)
      }
      break
    }
    case 'fists': {
      // giant fists slam the target (One Blow: one enormous one; Rapid Flow: a flurry)
      const count = look.bit === 'bigfist' ? 1 : look.fx === 'rapidflow' ? 6 : 3
      for (let i = 0; i < count; i++) {
        const at = MAX_STRIKE - 350 + i * (count > 3 ? 90 : 160)
        const kk = phase(ms, at, at + 260)
        if (kk <= 0 || ms > at + 700) continue
        const dir = st.ring[i % st.ring.length].a
        const dist = (1 - ease(kk)) * 160
        const size = look.bit === 'bigfist' ? 46 : 26
        const x = T.x + Math.cos(dir) * dist
        const y = T.y + Math.sin(dir) * dist * 0.6 - (1 - ease(kk)) * 40
        ctx.save()
        ctx.globalAlpha = 1 - phase(ms, at + 400, at + 700)
        ctx.translate(x, y)
        ctx.fillStyle = light
        ctx.strokeStyle = dark
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.roundRect(-size, -size * 0.8, size * 2, size * 1.6, size * 0.45)
        ctx.fill()
        ctx.stroke()
        for (let f = 1; f < 4; f++) {
          ctx.beginPath()
          ctx.moveTo(-size + (size / 2) * f, -size * 0.8)
          ctx.lineTo(-size + (size / 2) * f, 0)
          ctx.stroke()
        }
        ctx.restore()
        if (kk >= 1) {
          const ring = phase(ms, at + 260, at + 600)
          ctx.strokeStyle = rgba(main, 1 - ring)
          ctx.lineWidth = 5
          ctx.beginPath()
          ctx.arc(T.x, T.y, 20 + 70 * ring, 0, Math.PI * 2)
          ctx.stroke()
        }
      }
      break
    }
    case 'bolts': {
      if (ms < MAX_STRIKE - 400 || ms > MAX_STRIKE + 500) break
      ctx.lineJoin = 'round'
      for (let i = 0; i < 5; i++) {
        const x = T.x + rand(-70, 70)
        ctx.strokeStyle = rgba(main, 0.95)
        ctx.lineWidth = 7
        zigzag(ctx, x, -10, T.x + rand(-20, 20), T.y + rand(-10, 20), 22)
        ctx.strokeStyle = 'rgba(255,255,255,0.95)'
        ctx.lineWidth = 2.5
        zigzag(ctx, x, -10, T.x + rand(-20, 20), T.y + rand(-10, 20), 16)
      }
      break
    }
    case 'rings': {
      for (let i = 0; i < 5; i++) {
        const kk = phase(ms, MAX_STRIKE - 300 + i * 120, MAX_STRIKE + 400 + i * 120)
        if (kk <= 0 || kk >= 1) continue
        ctx.strokeStyle = rgba(i % 2 ? light : main, 1 - kk)
        ctx.lineWidth = 6
        ctx.beginPath()
        if (look.bit === 'press') ctx.ellipse(T.x, T.y - 120 + 150 * ease(kk), 90 - 50 * kk, 22, 0, 0, Math.PI * 2)
        else ctx.ellipse(T.x, T.y + 30, 20 + 170 * ease(kk), 8 + 50 * ease(kk), 0, 0, Math.PI * 2)
        ctx.stroke()
      }
      if (look.bit === 'aurora') {
        for (let i = 0; i < 5; i++) {
          const g = ctx.createLinearGradient(0, 0, 0, h * 0.6)
          g.addColorStop(0, rgba(i % 2 ? main : dark, 0.5 * fade * k))
          g.addColorStop(1, rgba(light, 0))
          ctx.fillStyle = g
          const x = (w / 5) * i + Math.sin(ms / 300 + i) * 20
          ctx.fillRect(x, 0, w / 7, h * 0.6)
        }
      }
      if (look.bit === 'root') {
        ctx.strokeStyle = rgba(dark, fade * k)
        ctx.lineWidth = 6
        for (const p of st.ring) {
          ctx.beginPath()
          ctx.moveTo(T.x, T.y + 40)
          ctx.quadraticCurveTo(T.x + Math.cos(p.a) * 60, T.y + 50, T.x + Math.cos(p.a) * 140 * k, T.y + 40 + Math.sin(p.a) * 20)
          ctx.stroke()
        }
      }
      break
    }
    case 'gas': {
      for (const p of st.rain) {
        const local = phase(ms, MAX_STRIKE - 400 + p.d * 0.5, MAX_LENGTH)
        if (local <= 0) continue
        const x = T.x + p.dx * (0.6 + local)
        const y = T.y + p.dy * 0.8 - local * 30
        const r = look.bit === 'eye' || look.bit === 'zzz' ? 9 : 14 + local * 16
        if (look.bit === 'eye' || look.bit === 'zzz') {
          const cg = ctx.createRadialGradient(x, y, 0, x, y, 30)
          cg.addColorStop(0, rgba(main, 0.6 * fade))
          cg.addColorStop(1, rgba(main, 0))
          ctx.fillStyle = cg
          ctx.beginPath()
          ctx.arc(x, y, 30, 0, Math.PI * 2)
          ctx.fill()
        }
        bit(ctx, look.bit, x, y, r, look.bit === 'zzz' ? -0.3 : p.o, look.colors, fade * (1 - local * 0.4))
      }
      break
    }
    case 'vines': {
      ctx.lineCap = 'round'
      for (let i = 0; i < 4; i++) {
        const kk = ease(phase(ms, MAX_STRIKE - 450 + i * 80, MAX_STRIKE + i * 80))
        if (kk <= 0) continue
        const sx = T.x - 120 + i * 80
        ctx.strokeStyle = rgba(dark, fade)
        ctx.lineWidth = 14
        ctx.beginPath()
        ctx.moveTo(sx, -10)
        ctx.quadraticCurveTo(sx + 60 * Math.sin(i), 40, T.x + (sx - T.x) * (1 - kk) * 0.3, -10 + (T.y + 10) * kk)
        ctx.stroke()
        ctx.strokeStyle = rgba(main, fade)
        ctx.lineWidth = 8
        ctx.stroke()
        bit(ctx, 'leaf', sx + 20, 30, 8, i, look.colors, fade)
      }
      break
    }
    case 'shield': {
      const up = ease(phase(ms, 100, 600))
      const r = 70 * up
      const g = ctx.createRadialGradient(U.x, U.y, r * 0.5, U.x, U.y, r)
      g.addColorStop(0, rgba(light, 0))
      g.addColorStop(0.85, rgba(main, 0.35 * fade))
      g.addColorStop(1, rgba(light, 0.9 * fade))
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(U.x, U.y, r, Math.PI, 0)
      ctx.lineTo(U.x + r, U.y + 30)
      ctx.lineTo(U.x - r, U.y + 30)
      ctx.closePath()
      ctx.fill()
      for (let i = 0; i < 6; i++) {
        const a = Math.PI + (i / 5) * Math.PI
        bit(ctx, 'star', U.x + Math.cos(a) * r, U.y + Math.sin(a) * r, 5 + Math.sin(ms / 80 + i) * 2, 0, look.colors, fade)
      }
      break
    }
    default:
  }
  // the impact: a flash and a shock ring (not for Max Guard)
  if (look.motif !== 'shield' && after > 0 && after < 0.5) {
    const kk = after * 2
    ctx.fillStyle = `rgba(255, 240, 245, ${0.55 * (1 - kk)})`
    ctx.fillRect(0, 0, w, h)
    const g = ctx.createRadialGradient(T.x, T.y, 0, T.x, T.y, 70 + 80 * kk)
    g.addColorStop(0, `rgba(255,255,255,${1 - kk})`)
    g.addColorStop(1, rgba(main, 0))
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(T.x, T.y, 70 + 80 * kk, 0, Math.PI * 2)
    ctx.fill()
  }
}

/** Plays a Max Move once per `playKey` (`anim` from the battle event, `by` who uses it). */
export default function GMaxMoveEffect({ anim, by, playKey }) {
  const canvas = useRef(null)

  useEffect(() => {
    const el = canvas.current
    if (!el || !anim) return undefined
    const look = maxLook(anim)
    const rect = el.getBoundingClientRect()
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    el.width = rect.width * dpr
    el.height = rect.height * dpr
    const ctx = el.getContext('2d')
    ctx.scale(dpr, dpr)
    const w = rect.width
    const h = rect.height
    const field = el.parentElement
    const f = field.getBoundingClientRect()
    const spot = (selector, fallback) => {
      const r = field.querySelector(selector)?.getBoundingClientRect()
      return r?.width ? { x: Math.min(w - 20, Math.max(20, r.left - f.left + r.width / 2)), y: Math.min(h - 30, Math.max(40, r.top - f.top + r.height * 0.55)) } : fallback
    }
    const partner = spot('.field__partner', { x: w / 2 - 90, y: 215 })
    const wild = spot('.field__wild', { x: w / 2 + 90, y: 118 })
    const [U, T] = by === 'partner' ? [partner, wild] : [wild, partner]
    const st = {
      ring: Array.from({ length: 7 }, (_, i) => ({ a: (i / 7) * Math.PI * 2 + rand(-0.2, 0.2), h: rand(0, 50), d: rand(0, 160) })),
      rain: Array.from({ length: 22 }, () => ({ dx: rand(-50, 50), dy: rand(-20, 26), r: rand(6, 11), d: rand(0, 380), o: rand(0, 6) })),
    }
    const start = performance.now()
    let frame = 0
    const tick = (now) => {
      const ms = now - start
      ctx.clearRect(0, 0, w, h)
      // the user flares with red Dynamax energy, and a Max energy vortex opens above the target
      const charge = phase(ms, 0, 500) * (1 - phase(ms, MAX_STRIKE, MAX_STRIKE + 300))
      if (charge > 0) {
        const g = ctx.createRadialGradient(U.x, U.y - 20, 0, U.x, U.y - 20, 90)
        g.addColorStop(0, `rgba(255, 220, 235, ${0.8 * charge})`)
        g.addColorStop(0.5, `rgba(255, 50, 110, ${0.5 * charge})`)
        g.addColorStop(1, 'rgba(160, 0, 50, 0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(U.x, U.y - 20, 90, 0, Math.PI * 2)
        ctx.fill()
        if (look.motif !== 'shield') {
          ctx.save()
          ctx.translate(T.x, Math.max(30, T.y - 120))
          ctx.rotate(ms / 150)
          for (let i = 0; i < 3; i++) {
            ctx.strokeStyle = `rgba(255, ${80 + i * 60}, 150, ${0.8 * charge})`
            ctx.lineWidth = 4
            ctx.beginPath()
            ctx.ellipse(0, 0, 50 - i * 12, 16 - i * 4, (i * Math.PI) / 3, 0, Math.PI * 2)
            ctx.stroke()
          }
          ctx.restore()
        }
      }
      motif(ctx, look, ms, st, U, T, w, h)
      if (ms < MAX_LENGTH) frame = requestAnimationFrame(tick)
      else ctx.clearRect(0, 0, w, h)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [anim, by, playKey])

  return <canvas ref={canvas} className="zmove-fx" data-move={anim?.id} aria-hidden="true" />
}
