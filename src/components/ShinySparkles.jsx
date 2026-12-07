import { useEffect, useRef } from 'react'

import './ZMoveEffect.css'

// Shiny Pokémon on the battle field sparkle all the time: little four-pointed stars twinkle
// around every sprite marked `.is-shiny` (wild or your partner), following it as it moves. When
// a shiny appears (`burstKey` changes) it also gives the games' burst of stars. (Not while your
// Pokémon is still being sent out, `.is-sending`: only once it's out of its ball.)

const STAR_COLORS = ['#fffbe0', '#fff38a', '#ffffff', '#bfefff']

function star(ctx, x, y, r, alpha, color) {
  if (alpha <= 0) return
  ctx.globalAlpha = Math.min(1, alpha)
  ctx.fillStyle = color
  ctx.beginPath()
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2
    const rr = i % 2 ? r * 0.28 : r
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
  }
  ctx.closePath()
  ctx.fill()
  ctx.globalAlpha = 1
}

export default function ShinySparkles({ burstKey = null }) {
  const canvas = useRef(null)

  useEffect(() => {
    const el = canvas.current
    if (!el) return undefined
    const ctx = el.getContext('2d')
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    let w = 0
    let h = 0
    // each twinkle: a spot around the sprite (fractions of its box), its own timing and size
    const twinkles = Array.from({ length: 14 }, (_, i) => ({
      fx: Math.random(),
      fy: Math.random() * 0.9,
      period: 900 + Math.random() * 900,
      offset: Math.random() * 2000,
      r: 3 + Math.random() * 4,
      color: STAR_COLORS[i % STAR_COLORS.length],
    }))
    const burst = Array.from({ length: 10 }, (_, i) => ({ a: (i / 10) * Math.PI * 2, r: 5 + Math.random() * 3 }))
    const start = performance.now()
    let frame = 0

    const tick = (now) => {
      const rect = el.getBoundingClientRect()
      if (Math.round(rect.width * dpr) !== Math.round(w * dpr) || Math.round(rect.height * dpr) !== Math.round(h * dpr)) {
        w = rect.width
        h = rect.height
        el.width = w * dpr
        el.height = h * dpr
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      }
      ctx.clearRect(0, 0, w, h)
      const field = el.parentElement
      for (const sprite of field?.querySelectorAll('.is-shiny:not(.is-fainted):not(.is-in-ball):not(.is-sending)') ?? []) {
        const s = sprite.getBoundingClientRect()
        if (!s.width) continue
        const box = { x: s.left - rect.left, y: s.top - rect.top, w: s.width, h: s.height }
        for (const tw of twinkles) {
          const k = ((now + tw.offset) % tw.period) / tw.period // 0 → 1
          const alpha = Math.sin(k * Math.PI) // fades in and out
          // each twinkle moves to a new spot every cycle
          const cycle = Math.floor((now + tw.offset) / tw.period)
          const jx = ((cycle * 7919 + tw.fx * 997) % 100) / 100
          const jy = ((cycle * 104729 + tw.fy * 991) % 90) / 100
          star(ctx, box.x + jx * box.w, box.y + 0.05 * box.h + jy * box.h, tw.r * (0.5 + alpha * 0.7), alpha * 0.95, tw.color)
        }
        // the shiny burst when it appears
        const since = now - start
        if (burstKey && since < 1100) {
          const k = since / 1100
          const cx = box.x + box.w / 2
          const cy = box.y + box.h * 0.55
          for (const b of burst) {
            const d = 12 + 60 * (1 - (1 - k) ** 2)
            star(ctx, cx + Math.cos(b.a + k) * d, cy + Math.sin(b.a + k) * d, b.r * (1.3 - k), 1 - k, '#fff38a')
          }
        }
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [burstKey])

  return <canvas ref={canvas} className="zmove-fx shiny-fx" aria-hidden="true" />
}
