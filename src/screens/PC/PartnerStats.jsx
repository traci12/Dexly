import { useEffect, useState } from 'react'

import { hpAt, statAt } from '../../lib/battle.js'
import { loadDexStats, savedDexStats } from '../../lib/dexStats.js'
import { ITEMS } from '../../lib/bag.js'
import { heldIds, megaFits } from '../../lib/held.js'
import { typeStyle } from '../../lib/types.js'
import { evsOf, ivsOf } from '../../lib/training.js'

const LABELS = ['HP', 'Attack', 'Defense', 'Sp. Atk', 'Sp. Def', 'Speed']

// a stat's value at `level` (the same numbers battles use — with its IVs and EVs from Training)
const valueAt = (base, i, level, iv = 0, ev = 0) => (i === 0 ? hpAt(base, level, iv, ev) : statAt(base, level, iv, ev))

/**
 * Your partner's stats at its level (as used in battle), its types and base stats — and, when
 * it holds its own Mega Stone, what Mega Evolving would change.
 */
export default function PartnerStats({ partner }) {
  const [dexStats, setDexStats] = useState(savedDexStats)
  const [showMega, setShowMega] = useState(false)

  useEffect(() => {
    let alive = true
    loadDexStats()
      .then((data) => alive && setDexStats(data))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  const look = partner.form ?? partner.id
  const base = dexStats?.stats[look] ?? dexStats?.stats[partner.id]
  if (!base) return null
  // (the first Mega Stone it holds that fits)
  const item = heldIds(partner).map((id) => ITEMS[id]).find((i) => megaFits(i, partner)) ?? null
  const megaId = megaFits(item, partner) ? item.megaForm : null
  const megaBase = megaId ? dexStats.stats[megaId] : null
  const shown = showMega && megaBase ? megaBase : base
  const types = (showMega && megaId ? dexStats.types[megaId] : null) ?? dexStats.types[look] ?? dexStats.types[partner.id] ?? []
  const level = partner.level
  const ivs = ivsOf(partner)
  const evs = evsOf(partner)
  const evTotal = evs.reduce((a, c) => a + c, 0)
  // bar scale: the highest a stat can be at this level (base 255)
  const top = (i) => valueAt(255, i, level)
  const total = shown.reduce((a, b) => a + b, 0)

  return (
    <div className="partner-stats">
      <div className="partner-stats__head">
        <span className="partner-moves__title">Stats · Lv. {level}</span>
        <span className="partner-stats__types">
          {types.map((t) => (
            <span key={t} className="dex-card__type" style={typeStyle(t)}>
              {t}
            </span>
          ))}
        </span>
      </div>
      {megaBase && (
        <button type="button" className={`partner-stats__mega${showMega ? ' is-on' : ''}`} onClick={() => setShowMega((on) => !on)}>
          {showMega ? 'Mega ✓ — tap for normal' : 'Preview Mega Evolution'}
        </button>
      )}
      <ul className="partner-stats__list">
        <li className="partner-stats__cols" aria-hidden="true">
          <span />
          <span />
          <span />
          <span title="IVs (0–31) — Hyper Training makes one 31">IV</span>
          <span title="EVs (0–252) — from Training">EV</span>
          <span title="Base stat">Base</span>
        </li>
        {shown.map((b, i) => {
          const value = valueAt(b, i, level, ivs[i], evs[i])
          const before = showMega && megaBase ? valueAt(base[i], i, level, ivs[i], evs[i]) : value
          const diff = value - before
          return (
            <li key={LABELS[i]}>
              <span className="partner-stats__label">{LABELS[i]}</span>
              <span className="partner-stats__value">
                {value}
                {diff !== 0 && <small className={diff > 0 ? 'is-up' : 'is-down'}>{diff > 0 ? `+${diff}` : diff}</small>}
              </span>
              <span className="partner-stats__bar" aria-hidden="true">
                <span style={{ width: `${Math.min(100, (value / top(i)) * 100)}%`, background: barColor(b) }} />
              </span>
              <span className={`partner-stats__iv${ivs[i] >= 31 ? ' is-max' : ''}`} title={`IV ${ivs[i]} of 31`}>
                {ivs[i]}
              </span>
              <span className={`partner-stats__ev${evs[i] >= 252 ? ' is-max' : ''}`} title={`EV ${evs[i]} of 252`}>
                {evs[i]}
              </span>
              <span className="partner-stats__base" title="Base stat">
                {b}
              </span>
            </li>
          )
        })}
        <li className="partner-stats__totals">
          <span className="partner-stats__label">Total</span>
          <span />
          <span />
          <span className="partner-stats__iv">{ivs.reduce((a, c) => a + c, 0)}</span>
          <span className={`partner-stats__ev${evTotal >= 510 ? ' is-max' : ''}`} title={`${evTotal} of 510 EVs`}>
            {evTotal}
          </span>
          <span className="partner-stats__base">{total}</span>
        </li>
      </ul>
      <p className="partner-stats__note">
        IV: 0–31 (Hyper Training with a Silver Bottle Cap makes it 31). EV: 0–252 a stat, {evTotal}/510 used — raise them on
        the PC’s Training tab. Bond adds Speed and critical hits in battle.
      </p>
    </div>
  )
}

// like the Pokédex: low red → high green/teal
function barColor(base) {
  if (base < 50) return '#f34444'
  if (base < 80) return '#ff9f2e'
  if (base < 100) return '#ffd23f'
  if (base < 120) return '#9bd94a'
  return '#23cd9e'
}
