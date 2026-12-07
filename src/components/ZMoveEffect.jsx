import { useEffect, useRef } from 'react'

import './ZMoveEffect.css'

// A Z-Move's own animation, one per type, drawn on a canvas over the battle field while the
// Z-Move lands (about 2 seconds). The wild Pokémon stands upper right, your partner lower left.

const DURATION = 2100
// signature Z-Moves run longer
const DURATIONS = { pikashunium: 3000 }
// 10,000,000 Volt Thunderbolt: the seven caps' colours
const CAP_COLORS = ['#ff3b3b', '#ff9a1f', '#ffe034', '#45d96a', '#3aa8ff', '#5b5bff', '#c45bff']

const rand = (a, b) => a + Math.random() * (b - a)
const ease = (t) => 1 - (1 - t) ** 3
const clamp01 = (t) => Math.max(0, Math.min(1, t))
// a phase of the animation: 0 → 1 between `from` and `to` (fractions of the whole)
const phase = (t, from, to) => clamp01((t - from) / (to - from))

function glow(ctx, x, y, r, inner, outer, alpha = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, r))
  g.addColorStop(0, inner)
  g.addColorStop(1, outer)
  ctx.globalAlpha = alpha
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, Math.max(1, r), 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
}

function bolt(ctx, x1, y1, x2, y2, spread) {
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  const steps = 8
  for (let i = 1; i < steps; i++) {
    const k = i / steps
    ctx.lineTo(x1 + (x2 - x1) * k + rand(-spread, spread), y1 + (y2 - y1) * k + rand(-spread / 2, spread / 2))
  }
  ctx.lineTo(x2, y2)
  ctx.stroke()
}

function star(ctx, x, y, r, points = 4) {
  ctx.beginPath()
  for (let i = 0; i < points * 2; i++) {
    const a = (i * Math.PI) / points - Math.PI / 2
    const rr = i % 2 ? r * 0.38 : r
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
  }
  ctx.closePath()
  ctx.fill()
}

// Particles made once per animation
function setup(type, w, h) {
  const n = (count, make) => Array.from({ length: count }, make)
  switch (type) {
    case 'ice':
      return { shards: n(46, () => ({ x: rand(0, w), y: rand(-h, 0), v: rand(0.8, 1.6), r: rand(3, 8), a: rand(0, 6) })) }
    case 'poison':
      return {
        drops: n(70, () => ({ x: rand(0, w), y: rand(-h, 0), v: rand(1, 1.8), l: rand(8, 18) })),
        bubbles: n(26, () => ({ x: rand(-30, 30), y: rand(0, 40), r: rand(3, 9), v: rand(0.5, 1.2) })),
      }
    case 'grass':
      return { petals: n(40, () => ({ a: rand(0, Math.PI * 2), v: rand(0.5, 1.2), r: rand(4, 8), spin: rand(-6, 6) })) }
    case 'ground':
    case 'rock':
      return { rocks: n(28, () => ({ a: rand(-Math.PI, 0), v: rand(0.4, 1), r: rand(4, 11), spin: rand(-5, 5) })) }
    case 'fairy':
      return { sparkles: n(40, () => ({ x: rand(0, w), y: rand(0, h), r: rand(3, 8), d: rand(0, 0.6) })) }
    case 'ghost':
      return { wisps: n(9, (_, i) => ({ a: (i / 9) * Math.PI * 2, d: rand(0, 0.3), r: rand(40, 70) })) }
    case 'dark':
      return { bits: n(60, () => ({ a: rand(0, Math.PI * 2), r: rand(60, Math.max(w, h)), v: rand(0.6, 1.2) })) }
    case 'fighting':
      return { hits: n(9, (_, i) => ({ dx: rand(-40, 40), dy: rand(-35, 35), at: 0.12 + i * 0.07 })) }
    case 'normal':
    case 'flying':
      return { lines: n(30, () => ({ y: rand(-0.3, 0.3), o: rand(0, 1), l: rand(40, 120) })) }
    case 'pikashunium':
      return {
        orbs: CAP_COLORS.map((color, i) => ({ color, a: (i / CAP_COLORS.length) * Math.PI * 2, r: rand(110, 150) })),
        sparks: n(60, () => ({
          a: rand(0, Math.PI * 2),
          v: rand(60, 220),
          r: rand(1.5, 4),
          c: CAP_COLORS[Math.floor(rand(0, 7))],
        })),
        stars: n(40, () => ({ x: rand(0, w), y: rand(0, h * 0.7), r: rand(0.6, 1.8), d: rand(0, 6) })),
      }
    default:
      return {}
  }
}

const DRAW = {
  // Breakneck Blitz: a white-hot charge across the field and a big impact ring
  normal(ctx, t, s, P, F) {
    const k = ease(phase(t, 0, 0.45))
    const x = P.x + (F.x - P.x) * k
    const y = P.y + (F.y - P.y) * k
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'
    ctx.lineWidth = 3
    for (const line of s.lines) {
      const ox = ((line.o + t * 3) % 1) * -line.l * 2
      ctx.beginPath()
      ctx.moveTo(x + ox, y + line.y * 120)
      ctx.lineTo(x + ox - line.l, y + line.y * 120 + line.l * 0.6)
      ctx.stroke()
    }
    glow(ctx, x, y, 34, 'rgba(255,255,255,1)', 'rgba(255,240,200,0)')
    const hit = phase(t, 0.45, 1)
    if (hit > 0) {
      ctx.strokeStyle = `rgba(255,255,255,${1 - hit})`
      ctx.lineWidth = 10 * (1 - hit) + 2
      ctx.beginPath()
      ctx.arc(F.x, F.y, 20 + hit * 140, 0, Math.PI * 2)
      ctx.stroke()
      glow(ctx, F.x, F.y, 90 * (1 - hit) + 20, 'rgba(255,255,255,0.95)', 'rgba(255,220,150,0)', 1 - hit)
    }
  },
  // Inferno Overdrive: a fireball grows over your partner, then engulfs the foe
  fire(ctx, t, s, P, F, w, h) {
    const grow = ease(phase(t, 0, 0.35))
    const fly = ease(phase(t, 0.35, 0.6))
    const boom = phase(t, 0.6, 1)
    const x = P.x + (F.x - P.x) * fly
    const y = P.y - 60 * grow + (F.y - P.y + 60) * fly
    if (boom === 0) {
      glow(ctx, x, y, 22 + 38 * grow, 'rgba(255,255,210,1)', 'rgba(255,90,0,0)')
      glow(ctx, x, y, 14 + 24 * grow, 'rgba(255,240,150,1)', 'rgba(255,140,0,0.4)')
    } else {
      ctx.fillStyle = `rgba(255,110,0,${0.35 * (1 - boom)})`
      ctx.fillRect(0, 0, w, h)
      glow(ctx, F.x, F.y, 60 + 160 * ease(boom), 'rgba(255,250,200,1)', 'rgba(255,60,0,0)', 1 - boom * 0.8)
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2
        const r = 30 + 130 * ease(boom)
        glow(ctx, F.x + Math.cos(a) * r, F.y + Math.sin(a) * r * 0.6 - boom * 40, 20 * (1 - boom) + 6, 'rgba(255,220,120,1)', 'rgba(255,60,0,0)', 1 - boom)
      }
    }
  },
  // Hydro Vortex: a whirlpool spins up around the foe
  water(ctx, t, s, P, F, w, h) {
    const k = ease(phase(t, 0, 0.5))
    const fade = 1 - phase(t, 0.8, 1)
    ctx.fillStyle = `rgba(40,120,255,${0.2 * k * fade})`
    ctx.fillRect(0, 0, w, h)
    ctx.lineCap = 'round'
    for (let ring = 0; ring < 7; ring++) {
      const r = (20 + ring * 16) * k
      ctx.strokeStyle = `rgba(${150 + ring * 10},${210 + ring * 5},255,${0.85 * fade})`
      ctx.lineWidth = 5 - ring * 0.4
      ctx.beginPath()
      const spin = t * 14 + ring
      ctx.ellipse(F.x, F.y + 10, r * 1.3, r * 0.75, 0, spin, spin + Math.PI * 1.3)
      ctx.stroke()
    }
    for (let i = 0; i < 16; i++) {
      const a = t * 18 + i
      glow(ctx, F.x + Math.cos(a) * 90 * k, F.y + Math.sin(a) * 50 * k, 5, 'rgba(255,255,255,1)', 'rgba(120,200,255,0)', fade)
    }
  },
  // Bloom Doom: flowers burst open all over, then a beam of light
  grass(ctx, t, s, P, F, w, h) {
    const bloom = ease(phase(t, 0, 0.55))
    const beam = phase(t, 0.45, 0.85)
    const fade = 1 - phase(t, 0.85, 1)
    for (const petal of s.petals) {
      const r = 20 + 160 * bloom * petal.v
      const x = F.x + Math.cos(petal.a) * r
      const y = F.y + Math.sin(petal.a) * r * 0.7
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(petal.spin * t)
      ctx.globalAlpha = fade
      ctx.fillStyle = petal.v > 0.85 ? '#ff8fc7' : '#8ee06b'
      ctx.beginPath()
      ctx.ellipse(0, 0, petal.r * 1.6, petal.r * 0.8, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
    ctx.globalAlpha = 1
    if (beam > 0) {
      const g = ctx.createLinearGradient(P.x, P.y, F.x, F.y)
      g.addColorStop(0, `rgba(190,255,150,${0.9 * fade})`)
      g.addColorStop(1, `rgba(255,255,220,${fade})`)
      ctx.strokeStyle = g
      ctx.lineWidth = 26 * Math.sin(beam * Math.PI) + 4
      ctx.beginPath()
      ctx.moveTo(P.x, P.y)
      ctx.lineTo(F.x, F.y)
      ctx.stroke()
      glow(ctx, F.x, F.y, 70 * beam, 'rgba(255,255,230,1)', 'rgba(140,230,90,0)', fade)
    }
    ctx.fillStyle = `rgba(80,200,80,${0.12 * fade})`
    ctx.fillRect(0, 0, w, h)
  },
  // Gigavolt Havoc: lightning crashes down on the foe again and again
  electric(ctx, t, s, P, F, w, h) {
    const k = phase(t, 0.1, 0.9)
    if (k <= 0) return
    const flash = Math.floor(t * 18) % 3 === 0
    ctx.fillStyle = flash ? 'rgba(255,250,170,0.35)' : 'rgba(30,30,60,0.25)'
    ctx.fillRect(0, 0, w, h)
    ctx.lineJoin = 'round'
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = 'rgba(255,240,90,0.95)'
      ctx.lineWidth = 6
      bolt(ctx, F.x + rand(-60, 60), 0, F.x + rand(-10, 10), F.y, 28)
      ctx.strokeStyle = 'rgba(255,255,255,1)'
      ctx.lineWidth = 2
      bolt(ctx, F.x + rand(-60, 60), 0, F.x + rand(-10, 10), F.y, 22)
    }
    glow(ctx, F.x, F.y, 60 + rand(0, 30), 'rgba(255,255,255,1)', 'rgba(255,230,60,0)', 0.9)
  },
  // Subzero Slammer: the air freezes, ice shards rain and a crystal spike bursts up
  ice(ctx, t, s, P, F, w, h) {
    const fade = 1 - phase(t, 0.85, 1)
    ctx.fillStyle = `rgba(200,240,255,${0.35 * ease(phase(t, 0, 0.4)) * fade})`
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = `rgba(230,250,255,${0.95 * fade})`
    for (const shard of s.shards) {
      const y = shard.y + t * h * 2 * shard.v
      ctx.save()
      ctx.translate(shard.x, y)
      ctx.rotate(shard.a + t * 4)
      ctx.beginPath()
      ctx.moveTo(0, -shard.r * 2)
      ctx.lineTo(shard.r * 0.6, 0)
      ctx.lineTo(0, shard.r * 2)
      ctx.lineTo(-shard.r * 0.6, 0)
      ctx.fill()
      ctx.restore()
    }
    const spike = ease(phase(t, 0.45, 0.7))
    if (spike > 0) {
      ctx.fillStyle = `rgba(170,230,255,${0.9 * fade})`
      ctx.strokeStyle = `rgba(255,255,255,${fade})`
      ctx.lineWidth = 2
      for (let i = -2; i <= 2; i++) {
        const height = (110 - Math.abs(i) * 25) * spike
        ctx.beginPath()
        ctx.moveTo(F.x + i * 22 - 14, F.y + 40)
        ctx.lineTo(F.x + i * 22, F.y + 40 - height)
        ctx.lineTo(F.x + i * 22 + 14, F.y + 40)
        ctx.fill()
        ctx.stroke()
      }
    }
  },
  // All-Out Pummeling: a flurry of punches, each a burst on the foe
  fighting(ctx, t, s, P, F) {
    for (const hit of s.hits) {
      const k = phase(t, hit.at, hit.at + 0.16)
      if (k <= 0 || k >= 1) continue
      const x = F.x + hit.dx
      const y = F.y + hit.dy
      ctx.fillStyle = `rgba(255,140,40,${1 - k})`
      star(ctx, x, y, 18 + 40 * k, 8)
      ctx.fillStyle = `rgba(255,255,255,${1 - k})`
      star(ctx, x, y, 8 + 18 * k, 8)
    }
    const final = phase(t, 0.8, 1)
    if (final > 0) glow(ctx, F.x, F.y, 40 + 120 * final, 'rgba(255,255,255,1)', 'rgba(255,120,0,0)', 1 - final)
  },
  // Acid Downpour: a toxic swamp bubbles up and acid rains down
  poison(ctx, t, s, P, F, w, h) {
    const fade = 1 - phase(t, 0.85, 1)
    ctx.fillStyle = `rgba(120,40,160,${0.28 * fade})`
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = `rgba(190,110,255,${0.8 * fade})`
    ctx.lineWidth = 2
    for (const drop of s.drops) {
      const y = drop.y + t * h * 2.2 * drop.v
      ctx.beginPath()
      ctx.moveTo(drop.x, y)
      ctx.lineTo(drop.x - 3, y + drop.l)
      ctx.stroke()
    }
    for (const bubble of s.bubbles) {
      const y = F.y + 40 + bubble.y - t * 140 * bubble.v
      ctx.strokeStyle = `rgba(210,150,255,${fade})`
      ctx.fillStyle = `rgba(160,60,220,${0.5 * fade})`
      ctx.beginPath()
      ctx.arc(F.x + bubble.x * 2, y, bubble.r, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
    }
  },
  // Tectonic Rage: the ground splits and rocks burst up (with a quake)
  ground(ctx, t, s, P, F, w, h) {
    const k = ease(phase(t, 0.1, 0.7))
    const fade = 1 - phase(t, 0.85, 1)
    ctx.strokeStyle = `rgba(90,50,20,${fade})`
    ctx.lineWidth = 4
    for (let i = 0; i < 5; i++) {
      ctx.beginPath()
      ctx.moveTo(F.x, F.y + 40)
      ctx.lineTo(F.x + (i - 2) * 60 * k, F.y + 40 + 30 * k * (i % 2 ? 1 : 0.4))
      ctx.stroke()
    }
    for (const rock of s.rocks) {
      const r = 160 * k * rock.v
      ctx.save()
      ctx.translate(F.x + Math.cos(rock.a) * r, F.y + 40 + Math.sin(rock.a) * r - 80 * Math.sin(k * Math.PI) * rock.v)
      ctx.rotate(rock.spin * t)
      ctx.globalAlpha = fade
      ctx.fillStyle = '#a0703a'
      ctx.fillRect(-rock.r, -rock.r, rock.r * 2, rock.r * 2)
      ctx.restore()
    }
    ctx.globalAlpha = 1
    ctx.fillStyle = `rgba(160,110,50,${0.18 * fade})`
    ctx.fillRect(0, 0, w, h)
  },
  // Supersonic Skystrike: a streak shoots up into the sky and dives onto the foe
  flying(ctx, t, s, P, F, w) {
    const up = ease(phase(t, 0, 0.4))
    const down = ease(phase(t, 0.45, 0.7))
    const x = down > 0 ? w * 0.5 + (F.x - w * 0.5) * down : P.x + (w * 0.5 - P.x) * up
    const y = down > 0 ? -20 + (F.y + 20) * down : P.y + (-20 - P.y) * up
    ctx.strokeStyle = 'rgba(200,230,255,0.85)'
    ctx.lineWidth = 2
    for (const line of s.lines) {
      const ox = ((line.o + t * 4) % 1) * 200
      ctx.beginPath()
      ctx.moveTo(x - ox, y + line.y * 160)
      ctx.lineTo(x - ox - line.l, y + line.y * 160)
      ctx.stroke()
    }
    glow(ctx, x, y, 26, 'rgba(255,255,255,1)', 'rgba(150,200,255,0)')
    const hit = phase(t, 0.7, 1)
    if (hit > 0) glow(ctx, F.x, F.y, 40 + 120 * hit, 'rgba(255,255,255,1)', 'rgba(160,210,255,0)', 1 - hit)
  },
  // Shattered Psyche: waves of psychic power warp the air around the foe
  psychic(ctx, t, s, P, F, w, h) {
    const fade = 1 - phase(t, 0.85, 1)
    ctx.fillStyle = `rgba(255,90,180,${0.18 * fade})`
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 6; i++) {
      const k = (t * 2.4 + i / 6) % 1
      ctx.strokeStyle = `rgba(255,${120 + i * 20},220,${(1 - k) * fade})`
      ctx.lineWidth = 6 * (1 - k) + 1
      ctx.beginPath()
      ctx.ellipse(F.x, F.y, 10 + 170 * k, 6 + 100 * k, Math.sin(t * 6) * 0.3, 0, Math.PI * 2)
      ctx.stroke()
    }
    glow(ctx, F.x, F.y, 50, 'rgba(255,220,255,1)', 'rgba(255,80,200,0)', fade)
  },
  // Savage Spin-Out: threads of silk spin around and bind the foe
  bug(ctx, t, s, P, F) {
    const k = ease(phase(t, 0, 0.7))
    const fade = 1 - phase(t, 0.85, 1)
    ctx.strokeStyle = `rgba(245,255,220,${0.9 * fade})`
    ctx.lineWidth = 2
    for (let i = 0; i < 14; i++) {
      ctx.beginPath()
      const r = 120 - 90 * k + i * 3
      const a0 = t * 16 + i
      ctx.ellipse(F.x, F.y, r, r * 0.55, i * 0.22, a0, a0 + Math.PI * 1.5)
      ctx.stroke()
    }
    glow(ctx, F.x, F.y, 50 * k, 'rgba(230,255,150,0.9)', 'rgba(140,190,40,0)', fade)
  },
  // Continental Crush: a giant rock falls from the sky onto the foe
  rock(ctx, t, s, P, F, w, h) {
    const fall = ease(phase(t, 0.05, 0.55))
    const boom = phase(t, 0.55, 1)
    const size = Math.min(w, h) * 0.32
    if (boom === 0) {
      ctx.save()
      ctx.translate(F.x, -size + (F.y + size) * fall)
      ctx.rotate(t * 2)
      ctx.fillStyle = '#8a6a48'
      ctx.strokeStyle = '#4d3a26'
      ctx.lineWidth = 4
      ctx.beginPath()
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        const r = size * (i % 2 ? 0.85 : 1)
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
      }
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    } else {
      for (const rock of s.rocks) {
        const r = 180 * ease(boom) * rock.v
        ctx.fillStyle = `rgba(140,105,70,${1 - boom})`
        ctx.fillRect(F.x + Math.cos(rock.a) * r - rock.r, F.y + Math.sin(rock.a) * r * 0.6 - rock.r, rock.r * 2, rock.r * 2)
      }
      glow(ctx, F.x, F.y, 80 + 100 * boom, 'rgba(230,210,180,0.9)', 'rgba(140,105,70,0)', 1 - boom)
    }
  },
  // Never-Ending Nightmare: darkness falls and ghostly hands reach for the foe
  ghost(ctx, t, s, P, F, w, h) {
    const fade = 1 - phase(t, 0.85, 1)
    ctx.fillStyle = `rgba(20,0,40,${0.55 * ease(phase(t, 0, 0.3)) * fade})`
    ctx.fillRect(0, 0, w, h)
    for (const wisp of s.wisps) {
      const k = ease(phase(t, 0.1 + wisp.d, 0.7 + wisp.d * 0.5))
      const r = wisp.r * (2.2 - 1.6 * k)
      const x = F.x + Math.cos(wisp.a + t * 2) * r
      const y = F.y + Math.sin(wisp.a + t * 2) * r * 0.6
      glow(ctx, x, y, 26, 'rgba(200,120,255,0.95)', 'rgba(90,0,160,0)', fade)
      ctx.strokeStyle = `rgba(170,90,255,${0.6 * fade})`
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.quadraticCurveTo((x + F.x) / 2, y + 30, F.x, F.y)
      ctx.stroke()
    }
  },
  // Devastating Drake: a dragon-shaped aura soars and crashes down
  dragon(ctx, t, s, P, F, w) {
    const k = ease(phase(t, 0, 0.75))
    ctx.lineCap = 'round'
    for (let i = 0; i < 18; i++) {
      const u = Math.max(0, k - i * 0.03)
      const x = P.x + (F.x - P.x) * u + Math.sin(u * 9) * 30
      const y = P.y + (F.y - P.y) * u - Math.sin(u * Math.PI) * 120
      glow(ctx, x, y, 24 - i, i ? 'rgba(140,90,255,0.9)' : 'rgba(255,255,255,1)', 'rgba(60,20,200,0)', 1 - i / 20)
    }
    const hit = phase(t, 0.75, 1)
    if (hit > 0) glow(ctx, F.x, F.y, 50 + 130 * hit, 'rgba(230,210,255,1)', 'rgba(90,40,255,0)', 1 - hit)
    void w
  },
  // Black Hole Eclipse: a black hole opens and drags everything in
  dark(ctx, t, s, P, F, w, h) {
    const k = ease(phase(t, 0, 0.4))
    const fade = 1 - phase(t, 0.85, 1)
    ctx.fillStyle = `rgba(10,0,20,${0.5 * k * fade})`
    ctx.fillRect(0, 0, w, h)
    for (const bit of s.bits) {
      const r = bit.r * (1 - ((t * bit.v * 1.6) % 1))
      ctx.fillStyle = `rgba(190,140,255,${fade})`
      ctx.fillRect(F.x + Math.cos(bit.a + t * 5) * r, F.y + Math.sin(bit.a + t * 5) * r * 0.7, 3, 3)
    }
    glow(ctx, F.x, F.y, 70 * k, 'rgba(0,0,0,1)', 'rgba(80,0,120,0)', fade)
    ctx.strokeStyle = `rgba(200,150,255,${0.8 * fade})`
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(F.x, F.y, 44 * k, 0, Math.PI * 2)
    ctx.stroke()
  },
  // Corkscrew Crash: a spinning steel drill bores into the foe, sparks flying
  steel(ctx, t, s, P, F) {
    const k = ease(phase(t, 0, 0.65))
    const x = P.x + (F.x - P.x) * k
    const y = P.y + (F.y - P.y) * k
    const angle = Math.atan2(F.y - P.y, F.x - P.x)
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = i % 2 ? 'rgba(230,235,245,0.95)' : 'rgba(140,150,170,0.95)'
      ctx.lineWidth = 6
      ctx.beginPath()
      ctx.ellipse(-i * 12, 0, 8, 30 - i * 4, 0, t * 40 + i, t * 40 + i + Math.PI)
      ctx.stroke()
    }
    ctx.restore()
    const hit = phase(t, 0.6, 1)
    if (hit > 0) {
      ctx.strokeStyle = `rgba(255,230,120,${1 - hit})`
      ctx.lineWidth = 2
      for (let i = 0; i < 16; i++) {
        const a = rand(0, Math.PI * 2)
        ctx.beginPath()
        ctx.moveTo(F.x, F.y)
        ctx.lineTo(F.x + Math.cos(a) * rand(30, 110) * hit, F.y + Math.sin(a) * rand(30, 110) * hit)
        ctx.stroke()
      }
    }
  },
  // Twinkle Tackle: a burst of pink sparkles and stars
  fairy(ctx, t, s, P, F, w, h) {
    const fade = 1 - phase(t, 0.85, 1)
    ctx.fillStyle = `rgba(255,170,220,${0.22 * fade})`
    ctx.fillRect(0, 0, w, h)
    for (const sparkle of s.sparkles) {
      const twinkle = Math.abs(Math.sin((t - sparkle.d) * 14))
      ctx.fillStyle = `rgba(255,${200 + sparkle.r * 5},240,${twinkle * fade})`
      star(ctx, sparkle.x, sparkle.y, sparkle.r * (0.6 + twinkle))
    }
    const k = ease(phase(t, 0.2, 0.7))
    glow(ctx, P.x + (F.x - P.x) * k, P.y + (F.y - P.y) * k, 30, 'rgba(255,255,255,1)', 'rgba(255,120,200,0)', fade)
  },
}

// 10,000,000 Volt Thunderbolt (Pikachu in a Cap's own Z-Move): the sky goes dark, seven
// cap-coloured sparks gather round Pikachu as it charges, it fires seven rainbow bolts into the
// sky, and they come down on the foe as one colossal thunderbolt, with a white-out flash
function pikashunium(ctx, t, s, spot, F, w, h) {
  // (Pikachu is small: it stands below the middle of its spot)
  const P = { x: spot.x, y: spot.y + 35 * (h / 300) }
  const fade = 1 - phase(t, 0.9, 1)
  // night falls, with stars
  ctx.fillStyle = `rgba(8,10,40,${0.6 * ease(phase(t, 0, 0.15)) * fade})`
  ctx.fillRect(0, 0, w, h)
  for (const st of s.stars) {
    ctx.fillStyle = `rgba(255,255,230,${Math.abs(Math.sin(t * 9 + st.d)) * 0.8 * fade})`
    ctx.fillRect(st.x, st.y, st.r, st.r)
  }
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  // 1. charge (0–0.38): seven coloured orbs spiral in to Pikachu; a crackling yellow aura
  const charge = phase(t, 0, 0.38)
  if (t < 0.45) {
    const pulse = 0.75 + 0.25 * Math.sin(t * 80)
    glow(ctx, P.x, P.y, (40 + 50 * ease(charge)) * pulse, 'rgba(255,255,200,1)', 'rgba(255,220,40,0)', 0.9)
    s.orbs.forEach((orb) => {
      const a = orb.a + charge * 7
      const r = orb.r * (1 - ease(charge)) + 12
      const x = P.x + Math.cos(a) * r
      const y = P.y + Math.sin(a) * r * 0.6
      glow(ctx, x, y, 16, 'rgba(255,255,255,1)', `${orb.color}00`, 1)
      ctx.fillStyle = orb.color
      ctx.beginPath()
      ctx.arc(x, y, 6, 0, Math.PI * 2)
      ctx.fill()
    })
    ctx.strokeStyle = 'rgba(255,240,90,0.9)'
    ctx.lineWidth = 2
    for (let i = 0; i < 3; i++) {
      const a = rand(0, Math.PI * 2)
      bolt(ctx, P.x, P.y, P.x + Math.cos(a) * rand(40, 80), P.y + Math.sin(a) * rand(30, 60), 10)
    }
  }

  // 2. seven rainbow bolts shoot up into the sky (0.36–0.6) and meet high above the foe
  const sky = { x: F.x, y: -10 }
  const up = phase(t, 0.36, 0.52)
  if (up > 0 && t < 0.62) {
    CAP_COLORS.forEach((color, i) => {
      const spread = (i - 3) * 26 * (1 - up)
      const x2 = P.x + (sky.x + spread - P.x) * ease(up)
      const y2 = P.y + (sky.y - P.y) * ease(up)
      ctx.strokeStyle = color
      ctx.lineWidth = 7
      bolt(ctx, P.x + (i - 3) * 4, P.y - 10, x2, y2, 16)
      ctx.strokeStyle = 'rgba(255,255,255,0.95)'
      ctx.lineWidth = 2
      bolt(ctx, P.x + (i - 3) * 4, P.y - 10, x2, y2, 10)
    })
    glow(ctx, sky.x, 20, 40 + 90 * up, 'rgba(255,255,255,1)', 'rgba(255,240,120,0)', up)
  }

  // 3. the colossal thunderbolt comes down on the foe (0.58–0.86)
  const down = phase(t, 0.58, 0.64)
  const strike = phase(t, 0.62, 0.88)
  if (down > 0 && strike < 1) {
    const tip = sky.y + (F.y - sky.y) * ease(down)
    const width = 1 - strike
    CAP_COLORS.forEach((color, i) => {
      ctx.strokeStyle = color
      ctx.lineWidth = (22 - i * 2.4) * (0.5 + width)
      ctx.globalAlpha = 0.85
      bolt(ctx, F.x + (i - 3) * 3, sky.y, F.x, tip, 22)
    })
    ctx.globalAlpha = 1
    ctx.strokeStyle = 'rgba(255,255,255,1)'
    ctx.lineWidth = 6 * (0.5 + width)
    bolt(ctx, F.x, sky.y, F.x, tip, 14)
  }
  if (strike > 0) {
    // rainbow shock rings and sparks burst from the foe
    CAP_COLORS.forEach((color, i) => {
      const k = clamp01(strike * 1.4 - i * 0.05)
      if (k <= 0 || k >= 1) return
      ctx.strokeStyle = color
      ctx.globalAlpha = 1 - k
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.ellipse(F.x, F.y + 20, 20 + k * 180, 8 + k * 60, 0, 0, Math.PI * 2)
      ctx.stroke()
    })
    ctx.globalAlpha = 1
    for (const sp of s.sparks) {
      const d = sp.v * ease(strike)
      ctx.fillStyle = sp.c
      ctx.globalAlpha = 1 - strike
      ctx.beginPath()
      ctx.arc(F.x + Math.cos(sp.a) * d, F.y + Math.sin(sp.a) * d * 0.7, sp.r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    glow(ctx, F.x, F.y, 80 + 140 * strike, 'rgba(255,255,255,1)', 'rgba(255,230,80,0)', (1 - strike) * fade)
  }
  // the white-out as it lands
  const flash = phase(t, 0.62, 0.66) * (1 - phase(t, 0.66, 0.8))
  if (flash > 0) {
    ctx.fillStyle = `rgba(255,255,240,${0.9 * flash})`
    ctx.fillRect(0, 0, w, h)
  }
}
DRAW.pikashunium = pikashunium

/**
 * Plays the Z-Move animation for `type` once (it re-plays when `playKey` changes).
 * Screen-shaking types also shake the field (see ZMoveEffect.css).
 */
export default function ZMoveEffect({ type, playKey }) {
  const canvas = useRef(null)

  useEffect(() => {
    const el = canvas.current
    if (!el || !type) return undefined
    const draw = DRAW[type] ?? DRAW.normal
    const rect = el.getBoundingClientRect()
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    el.width = rect.width * dpr
    el.height = rect.height * dpr
    const ctx = el.getContext('2d')
    ctx.scale(dpr, dpr)
    const w = rect.width
    const h = rect.height
    // the Pokémon's spots: centred on their platforms, 90px either side of the middle
    const k = h / 300
    const foe = { x: w / 2 + 90 * k, y: 118 * k }
    const partner = { x: w / 2 - 90 * k, y: 215 * k }
    const state = setup(type, w, h)
    const start = performance.now()
    let frame = 0
    const tick = (now) => {
      const t = Math.min(1, (now - start) / (DURATIONS[type] ?? DURATION))
      ctx.clearRect(0, 0, w, h)
      draw(ctx, t, state, partner, foe, w, h)
      if (t < 1) frame = requestAnimationFrame(tick)
      else ctx.clearRect(0, 0, w, h)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [type, playKey])

  return <canvas ref={canvas} className={`zmove-fx zmove-fx--${type}`} aria-hidden="true" />
}
