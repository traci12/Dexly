import { useEffect, useRef } from 'react'

import './FormEffect.css'

const DURATION = { heat: 3600, wash: 4200, frost: 4600, fan: 3400, mow: 3800 }
const rand = (min, max) => min + Math.random() * (max - min)

/**
 * A Rotom form's attack, splashed over the start screen (canvas particles + a CSS tint):
 * heat = flames and embers, wash = water splashing onto the screen and dripping, frost =
 * creeping frost and snow, fan = gusts of wind, mow = blowing leaves. `from` = where the Rotom
 * is (0–1 of the width). Calls onDone when finished.
 */
export default function FormEffect({ type, from = 0.5, onDone }) {
  const canvasRef = useRef(null)
  const doneRef = useRef(onDone)

  useEffect(() => {
    doneRef.current = onDone
  }, [onDone])

  useEffect(() => {
    const canvas = canvasRef.current
    const parent = canvas.parentElement
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const W = parent.clientWidth
    const H = parent.clientHeight
    canvas.width = W * dpr
    canvas.height = H * dpr
    const ctx = canvas.getContext('2d')
    ctx.scale(dpr, dpr)
    const start = performance.now()
    const duration = DURATION[type] ?? 3500
    const ox = W * from
    const oy = H - 120
    const parts = []
    const stuck = [] // water drops on the "glass"
    let frame = 0
    let raf = 0

    const spawn = (t) => {
      const emitting = t < duration * 0.6
      if (!emitting) return
      if (type === 'heat')
        for (let i = 0; i < 9; i++)
          parts.push({ x: rand(-20, W + 20), y: H + 10, vx: rand(-0.4, 0.4), vy: rand(-5.5, -2.5), r: rand(14, 34), life: 0, max: rand(50, 90), kind: Math.random() < 0.15 ? 'ember' : 'flame' })
      if (type === 'wash' && t < duration * 0.35)
        for (let i = 0; i < 6; i++)
          parts.push({ x: ox + rand(-20, 20), y: oy, vx: rand(-4, 4), vy: rand(-9, -4), r: rand(3, 6), grow: rand(1.04, 1.07), life: 0, max: rand(28, 48) })
      if (type === 'frost' && frame % 2 === 0)
        for (let i = 0; i < 3; i++) parts.push({ x: rand(0, W), y: -10, vx: rand(-0.6, 0.6), vy: rand(1, 2.6), r: rand(1.5, 4), life: 0, max: 400, sway: rand(0, 6) })
      if (type === 'fan')
        for (let i = 0; i < 3; i++) parts.push({ x: -80, y: rand(0, H), vx: rand(14, 24), vy: rand(-1, 1), len: rand(60, 160), life: 0, max: 60, curve: rand(-0.04, 0.04) })
      if (type === 'mow' && frame % 2 === 0)
        for (let i = 0; i < 4; i++)
          parts.push({ x: ox + rand(-20, 20), y: oy + rand(-10, 10), vx: rand(-7, 7), vy: rand(-9, -2), r: rand(6, 11), rot: rand(0, 6.28), vr: rand(-0.25, 0.25), life: 0, max: rand(80, 140), hue: rand(80, 130), grass: Math.random() < 0.3 })
    }

    const draw = (now) => {
      const t = now - start
      frame += 1
      ctx.clearRect(0, 0, W, H)
      spawn(t)
      const fade = t > duration * 0.75 ? Math.max(0, 1 - (t - duration * 0.75) / (duration * 0.25)) : 1

      // frost creeping in from the edges
      if (type === 'frost') {
        const grow = Math.min(1, t / (duration * 0.45))
        const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * (0.62 - 0.32 * grow), W / 2, H / 2, Math.max(W, H) * 0.75)
        g.addColorStop(0, 'rgba(220,240,255,0)')
        g.addColorStop(0.6, `rgba(210,235,255,${0.55 * grow * fade})`)
        g.addColorStop(1, `rgba(245,252,255,${0.95 * grow * fade})`)
        ctx.fillStyle = g
        ctx.fillRect(0, 0, W, H)
        // ice crystals along the edges
        ctx.strokeStyle = `rgba(255,255,255,${0.7 * grow * fade})`
        ctx.lineWidth = 1.2
        for (let i = 0; i < 26; i++) {
          const edge = i % 4
          const p = ((i * 97) % 100) / 100
          const x = edge === 0 ? p * W : edge === 1 ? W : edge === 2 ? p * W : 0
          const y = edge === 0 ? 0 : edge === 1 ? p * H : edge === 2 ? H : p * H
          const len = 40 * grow + (i % 3) * 14 * grow
          const ang = Math.atan2(H / 2 - y, W / 2 - x)
          ctx.beginPath()
          ctx.moveTo(x, y)
          const ex = x + Math.cos(ang) * len
          const ey = y + Math.sin(ang) * len
          ctx.lineTo(ex, ey)
          for (const side of [-0.6, 0.6]) {
            ctx.moveTo(x + Math.cos(ang) * len * 0.5, y + Math.sin(ang) * len * 0.5)
            ctx.lineTo(x + Math.cos(ang) * len * 0.5 + Math.cos(ang + side) * len * 0.35, y + Math.sin(ang) * len * 0.5 + Math.sin(ang + side) * len * 0.35)
          }
          ctx.stroke()
        }
      }

      ctx.globalCompositeOperation = type === 'heat' ? 'lighter' : 'source-over'
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]
        p.life += 1
        const k = p.life / p.max
        if (k >= 1) {
          parts.splice(i, 1)
          continue
        }
        if (type === 'heat') {
          p.x += p.vx + Math.sin((p.life + i) * 0.2) * 0.6
          p.y += p.vy
          const r = p.kind === 'ember' ? 2.2 : p.r * (1 - k * 0.7)
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r)
          const a = (1 - k) * fade
          g.addColorStop(0, `rgba(255,250,200,${a})`)
          g.addColorStop(0.4, `rgba(255,170,40,${a * 0.85})`)
          g.addColorStop(1, 'rgba(220,40,0,0)')
          ctx.fillStyle = p.kind === 'ember' ? `rgba(255,220,120,${a})` : g
          ctx.beginPath()
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
          ctx.fill()
        } else if (type === 'wash') {
          p.x += p.vx
          p.y += p.vy
          p.vy += 0.12
          p.r *= p.grow // flying towards you
          if (p.r > 22) {
            stuck.push({ x: p.x, y: p.y, r: p.r * rand(0.6, 1), v: rand(0.3, 1.2), trail: 0 })
            parts.splice(i, 1)
            continue
          }
          ctx.fillStyle = `rgba(120,200,255,${0.8 * fade})`
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = `rgba(255,255,255,${0.7 * fade})`
          ctx.beginPath()
          ctx.arc(p.x - p.r * 0.3, p.y - p.r * 0.3, p.r * 0.25, 0, Math.PI * 2)
          ctx.fill()
        } else if (type === 'frost') {
          p.x += p.vx + Math.sin((p.life + p.sway) * 0.05) * 0.5
          p.y += p.vy
          ctx.fillStyle = `rgba(255,255,255,${0.95 * fade})`
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
          ctx.fill()
        } else if (type === 'fan') {
          p.x += p.vx
          p.y += p.vy
          p.vy += p.curve * p.vx
          ctx.strokeStyle = `rgba(255,255,255,${0.75 * (1 - k) * fade})`
          ctx.lineWidth = 2
          ctx.lineCap = 'round'
          ctx.beginPath()
          ctx.moveTo(p.x - p.len, p.y - p.vy * 4)
          ctx.quadraticCurveTo(p.x - p.len / 2, p.y + p.vy * 6, p.x, p.y)
          ctx.stroke()
        } else if (type === 'mow') {
          p.x += p.vx + 2.2 // the wind carries them across
          p.y += p.vy
          p.vy += 0.15
          p.vx *= 0.99
          p.rot += p.vr
          ctx.save()
          ctx.translate(p.x, p.y)
          ctx.rotate(p.rot)
          ctx.globalAlpha = (1 - k * 0.6) * fade
          ctx.fillStyle = `hsl(${p.hue} 60% ${p.grass ? 45 : 38}%)`
          ctx.beginPath()
          if (p.grass) ctx.rect(-1, -p.r, 2.4, p.r * 2)
          else ctx.ellipse(0, 0, p.r, p.r * 0.45, 0, 0, Math.PI * 2)
          ctx.fill()
          if (!p.grass) {
            ctx.strokeStyle = 'rgba(30,70,20,0.6)'
            ctx.beginPath()
            ctx.moveTo(-p.r, 0)
            ctx.lineTo(p.r, 0)
            ctx.stroke()
          }
          ctx.restore()
          ctx.globalAlpha = 1
        }
      }
      ctx.globalCompositeOperation = 'source-over'

      // water drops stuck on the glass, sliding down with a trail
      for (const d of stuck) {
        d.y += d.v
        d.trail = Math.min(d.trail + d.v, 90)
        const a = 0.55 * fade
        const trail = ctx.createLinearGradient(d.x, d.y - d.trail, d.x, d.y)
        trail.addColorStop(0, 'rgba(170,220,255,0)')
        trail.addColorStop(1, `rgba(170,220,255,${a * 0.7})`)
        ctx.fillStyle = trail
        ctx.fillRect(d.x - d.r * 0.25, d.y - d.trail, d.r * 0.5, d.trail)
        ctx.fillStyle = `rgba(150,210,255,${a})`
        ctx.beginPath()
        ctx.arc(d.x, d.y, d.r * 0.55, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = `rgba(255,255,255,${a})`
        ctx.beginPath()
        ctx.arc(d.x, d.y, d.r * 0.55, Math.PI * 1.1, Math.PI * 1.5)
        ctx.stroke()
      }

      if (t < duration) raf = requestAnimationFrame(draw)
      else doneRef.current?.()
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [type, from])

  return (
    <div className={`form-fx form-fx--${type}`} aria-hidden="true">
      <span className="form-fx__tint" />
      <canvas ref={canvasRef} className="form-fx__canvas" />
    </div>
  )
}
