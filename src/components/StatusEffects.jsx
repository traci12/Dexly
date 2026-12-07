import { useEffect, useRef } from 'react'

import './ZMoveEffect.css'

// Status conditions on the battle field, drawn over the Pokémon (following their sprites):
// - a burst when it gets one, or when it acts up: flames (burn), purple bubbles (poison), yellow
//   sparks (paralysis), drifting Z's (sleep), ice crystals (freeze), circling stars (confusion),
//   a jolt (flinch), green sparkles (cured)
// - all the time: Z's float up from a sleeping Pokémon; a frozen one is frosted with ice.
// `cond`: { partner, wild } lasting statuses; `fx`: { on, kind, key } the burst to play.

const COLORS = {
  brn: ['#ff7a1a', '#ffd34d', '#c22a00'],
  psn: ['#a548d8', '#e6b8ff', '#5e1f85'],
  tox: ['#8a2bd8', '#d9a8ff', '#3e0f6e'],
  par: ['#ffd21f', '#fffbd0', '#c79a00'],
  slp: ['#9db8ff', '#eef3ff', '#5a74c8'],
  frz: ['#7fe0ff', '#ffffff', '#3a9fc8'],
  confusion: ['#ffe14d', '#ffffff', '#ff8a3d'],
  flinch: ['#ffffff', '#ffffff', '#3b0a10'],
  cure: ['#4fd36a', '#e8ffe8', '#1f8a3a'],
}
const FX_LENGTH = 1100

const rand = (a, b) => a + Math.random() * (b - a)

function zzz(ctx, x, y, size, alpha, color) {
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha))
  ctx.fillStyle = color
  ctx.strokeStyle = '#2a3a7a'
  ctx.lineWidth = 2
  ctx.font = `900 ${size}px 'Lilita One', system-ui, sans-serif`
  ctx.strokeText('Z', x, y)
  ctx.fillText('Z', x, y)
  ctx.globalAlpha = 1
}

function spark(ctx, x, y, r, color) {
  ctx.strokeStyle = color
  ctx.lineWidth = 3
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(x - r, y - r * 0.6)
  ctx.lineTo(x + r * 0.1, y)
  ctx.lineTo(x - r * 0.2, y + r * 0.1)
  ctx.lineTo(x + r, y + r * 0.7)
  ctx.stroke()
}

function crystal(ctx, x, y, r, a, alpha) {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.translate(x, y)
  ctx.rotate(a)
  ctx.fillStyle = 'rgba(220, 250, 255, 0.85)'
  ctx.strokeStyle = 'rgba(60, 160, 210, 0.9)'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(0, -r * 1.6)
  ctx.lineTo(r * 0.6, 0)
  ctx.lineTo(0, r * 1.6)
  ctx.lineTo(-r * 0.6, 0)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

function star(ctx, x, y, r, color, alpha) {
  ctx.globalAlpha = alpha
  ctx.fillStyle = color
  ctx.strokeStyle = '#7a4a00'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2
    const rr = i % 2 ? r * 0.45 : r
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
  }
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.globalAlpha = 1
}

// one burst, `k` from 0 to 1, around a sprite box `b` ({ x, y, w, h, cx, cy })
function burst(ctx, kind, k, b, parts) {
  const [main, light, dark] = COLORS[kind] ?? COLORS.cure
  const fade = 1 - k
  switch (kind) {
    case 'brn':
      for (const p of parts) {
        const y = b.y + b.h * (0.95 - p.v * k)
        const g = ctx.createRadialGradient(b.x + p.fx * b.w, y, 0, b.x + p.fx * b.w, y, p.r)
        g.addColorStop(0, light)
        g.addColorStop(0.5, main)
        g.addColorStop(1, 'rgba(194, 42, 0, 0)')
        ctx.globalAlpha = fade
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(b.x + p.fx * b.w, y, p.r * (1 - k * 0.4), 0, Math.PI * 2)
        ctx.fill()
      }
      break
    case 'psn':
    case 'tox':
      for (const p of parts) {
        const y = b.y + b.h * (0.9 - p.v * k)
        ctx.globalAlpha = fade
        ctx.fillStyle = main
        ctx.strokeStyle = light
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(b.x + p.fx * b.w + Math.sin(k * 8 + p.o) * 4, y, p.r * 0.6, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      }
      break
    case 'par':
      if (Math.floor(k * 12) % 2 === 0)
        for (const p of parts.slice(0, 6)) spark(ctx, b.x + p.fx * b.w, b.y + p.fy * b.h, 9, Math.random() < 0.5 ? main : light)
      break
    case 'slp':
      for (let i = 0; i < 3; i++) {
        const kk = Math.min(1, Math.max(0, k * 1.4 - i * 0.2))
        zzz(ctx, b.cx + 10 + i * 12 + kk * 14, b.y + b.h * 0.3 - kk * 40 - i * 8, 14 + i * 5, 1 - kk, light)
      }
      break
    case 'frz':
      ctx.globalAlpha = 0.55 * fade
      ctx.fillStyle = 'rgba(180, 235, 255, 1)'
      ctx.fillRect(b.x, b.y, b.w, b.h)
      ctx.globalAlpha = 1
      for (const p of parts.slice(0, 8)) crystal(ctx, b.x + p.fx * b.w, b.y + p.fy * b.h, 6 + p.r * 0.4, p.o, fade)
      break
    case 'confusion':
      for (let i = 0; i < 4; i++) {
        const a = k * Math.PI * 4 + (i * Math.PI) / 2
        star(ctx, b.cx + Math.cos(a) * b.w * 0.35, b.y + 6 + Math.sin(a) * 8, 7, i % 2 ? main : light, Math.min(1, fade * 1.5))
      }
      break
    case 'flinch':
      ctx.globalAlpha = fade
      ctx.strokeStyle = dark
      ctx.lineWidth = 3
      for (let i = 0; i < 3; i++) {
        const x = b.cx - 14 + i * 14
        ctx.beginPath()
        ctx.moveTo(x, b.y - 14)
        ctx.lineTo(x + (i - 1) * 4, b.y + 2)
        ctx.stroke()
      }
      break
    default:
      // cured: green sparkles rise
      for (const p of parts.slice(0, 10)) star(ctx, b.x + p.fx * b.w, b.y + b.h * (0.9 - p.v * k), 5, light, fade)
  }
  ctx.globalAlpha = 1
}

export default function StatusEffects({ cond, fx }) {
  const canvas = useRef(null)
  const state = useRef({ cond, fx, start: 0 })
  useEffect(() => {
    state.current.cond = cond
  }, [cond])
  useEffect(() => {
    state.current.fx = fx
    state.current.start = performance.now()
  }, [fx])

  useEffect(() => {
    const el = canvas.current
    if (!el) return undefined
    const ctx = el.getContext('2d')
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const parts = Array.from({ length: 14 }, () => ({ fx: rand(0.1, 0.9), fy: rand(0.1, 0.9), v: rand(0.4, 0.9), r: rand(8, 16), o: rand(0, 6) }))
    const flakes = Array.from({ length: 6 }, () => ({ fx: rand(0.05, 0.95), fy: rand(0.1, 0.95), o: rand(0, 6) }))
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
      const field = el.parentElement
      const box = (side) => {
        const r = field?.querySelector(side === 'partner' ? '.field__partner' : '.field__wild')?.getBoundingClientRect()
        if (!r?.width) return null
        const x = r.left - rect.left
        const y = r.top - rect.top
        return { x, y, w: r.width, h: r.height, cx: x + r.width / 2, cy: y + r.height / 2 }
      }
      const { cond: c, fx: f, start } = state.current
      for (const side of ['partner', 'wild']) {
        const s = c?.[side]
        if (s !== 'slp' && s !== 'frz') continue
        const b = box(side)
        if (!b) continue
        if (s === 'slp') {
          // Z's drift up, one after another
          for (let i = 0; i < 3; i++) {
            const k = ((now / 1600 + i / 3) % 1 + 1) % 1
            zzz(ctx, b.cx + 6 + k * 18, b.y + b.h * 0.25 - k * 34, 11 + k * 8, Math.sin(k * Math.PI), '#eef3ff')
          }
        } else {
          // frosted over with ice
          ctx.globalAlpha = 0.28
          ctx.fillStyle = '#bff0ff'
          ctx.fillRect(b.x + b.w * 0.1, b.y + b.h * 0.1, b.w * 0.8, b.h * 0.85)
          ctx.globalAlpha = 1
          for (const p of flakes) crystal(ctx, b.x + p.fx * b.w, b.y + p.fy * b.h, 5, p.o + Math.sin(now / 900) * 0.2, 0.8)
        }
      }
      if (f && now - start < FX_LENGTH) {
        const b = box(f.on)
        if (b) burst(ctx, f.kind, (now - start) / FX_LENGTH, b, parts)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  return <canvas ref={canvas} className="zmove-fx status-fx" aria-hidden="true" />
}
