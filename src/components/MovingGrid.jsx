import { useEffect, useRef } from 'react'

import './MovingGrid.css'

const CELL = 28 // grid cell size in px
const GLYPHS = '0123456789ABCDEF<>/\\=+*#'
const FPS = 30

const randomGlyph = () => GLYPHS[Math.floor(Math.random() * GLYPHS.length)]

/**
 * Flat "matrix" grid for red backgrounds: a grid that drifts downward, with streams of glowing
 * characters raining down its columns (bright leading character, fading tail). Drawn on a
 * canvas, paused when off screen or the tab is hidden. Decorative only. With the system's
 * "reduce motion" setting on, it draws a still frame instead.
 * Put it as the first child of a container with the `has-grid` class.
 */
export default function MovingGrid() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    let width = 0
    let height = 0
    let streams = []
    let offset = 0
    let frame = 0
    let last = 0
    let visible = true

    const newStream = (col, anywhere) => ({
      col,
      // in rows; start above the top (or anywhere on the first draw)
      y: anywhere ? Math.random() * (height / CELL) : -Math.random() * 12,
      speed: 5 + Math.random() * 7, // rows per second
      length: 5 + Math.floor(Math.random() * 9),
      glyphs: Array.from({ length: 64 }, randomGlyph),
    })

    const resize = () => {
      const rect = canvas.parentElement.getBoundingClientRect()
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      width = rect.width
      height = rect.height
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const cols = Math.ceil(width / CELL)
      // Roughly every other column has a stream at a time.
      streams = Array.from({ length: cols }, (_, col) => newStream(col, true)).filter(() => Math.random() < 0.55)
      draw(0)
    }

    const draw = (dt) => {
      ctx.clearRect(0, 0, width, height)

      // Grid, drifting slowly downward.
      offset = (offset + dt * 12) % CELL
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)'
      ctx.lineWidth = 1
      ctx.beginPath()
      for (let x = 0; x <= width; x += CELL) {
        ctx.moveTo(x + 0.5, 0)
        ctx.lineTo(x + 0.5, height)
      }
      for (let y = offset - CELL; y <= height; y += CELL) {
        ctx.moveTo(0, y + 0.5)
        ctx.lineTo(width, y + 0.5)
      }
      ctx.stroke()

      // Matrix rain down the columns.
      ctx.font = '700 15px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      for (const s of streams) {
        s.y += s.speed * dt
        if (Math.random() < 0.06) s.glyphs[Math.floor(Math.random() * s.glyphs.length)] = randomGlyph()
        const head = Math.floor(s.y)
        const x = s.col * CELL + CELL / 2
        for (let k = 0; k < s.length; k++) {
          const row = head - k
          const y = row * CELL + CELL / 2 + offset
          if (y < -CELL || y > height + CELL) continue
          const glyph = s.glyphs[((row % 64) + 64) % 64]
          if (k === 0) {
            ctx.shadowColor = 'rgba(255, 240, 180, 0.9)'
            ctx.shadowBlur = 10
            ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
          } else {
            ctx.shadowBlur = 0
            ctx.fillStyle = `rgba(255, 214, 90, ${0.6 * (1 - k / s.length)})`
          }
          ctx.fillText(glyph, x, y)
        }
        ctx.shadowBlur = 0
        // Off the bottom → start again from the top in a random column.
        if ((head - s.length) * CELL > height) {
          Object.assign(s, newStream(Math.floor(Math.random() * Math.ceil(width / CELL)), false))
        }
      }
    }

    const loop = (time) => {
      frame = requestAnimationFrame(loop)
      if (!visible || document.hidden) {
        last = time
        return
      }
      const elapsed = time - last
      if (elapsed < 1000 / FPS) return
      last = time
      draw(Math.min(elapsed, 100) / 1000)
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas.parentElement)
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
    })
    visibility.observe(canvas)
    resize()
    if (!reduceMotion) frame = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      visibility.disconnect()
    }
  }, [])

  return <canvas ref={canvasRef} className="moving-grid" aria-hidden="true" />
}
