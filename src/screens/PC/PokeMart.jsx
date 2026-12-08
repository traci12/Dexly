import { useEffect, useState } from 'react'

import useBag from '../../hooks/useBag.js'
import usePartner from '../../hooks/usePartner.js'
import useTypewriter from '../../hooks/useTypewriter.js'
import { buy, formatMoney, HOLDABLE_KINDS, ITEMS, itemSprite, MART } from '../../lib/bag.js'
import { buzzPhone } from '../../lib/buzz.js'
import { heldNote } from '../../lib/heldNote.js'
import { progressOf, useLeague } from '../../lib/league.js'
import { sfxBuy, sfxClick, sfxGrumble, sfxTab } from '../../lib/sfx.js'
import './PokeMart.css'

// The Poké Mart: spend the Poké Dollars you win in battles. Its shelves, like the Bag's pockets —
// Poké Balls, Medicine, Evolution, Held items, Mega Stones, Z-Crystals, Tera Shards, Other — as
// tabs (each with its own colour and how many items it has), or search them all. Tap an item to
// open it (a shelf shows 5 items at a time and scrolls for the rest): what it does (and, for a held item, what it would do for your partner), how many you
// have, and a quantity to buy (− / + / Max, up to 99 or what you can afford), with the total.

// [id, name, the item kinds on it, its colour] (the same colours as the Bag's pockets)
const SHELVES = [
  ['balls', 'Poké Balls', ['ball'], '#e3350d'],
  ['hisui', 'Hisui Balls', ['hisui-ball'], '#8a6a3a'],
  ['medicine', 'Medicine', ['heal', 'cure', 'revive'], '#3aa760'],
  ['evolution', 'Evolution', ['stone', 'evo', 'cable'], '#8a5cd6'],
  ['held', 'Held Items', ['held'], '#e08a00'],
  ['mega', 'Mega Stones', ['mega'], '#2a6fc9'],
  ['z', 'Z-Crystals', ['zcrystal'], '#d14b8f'],
  ['tera', 'Tera Shards', ['tera'], '#2fb3c6'],
  ['other', 'Other', ['ability'], '#6b6b6b'],
]
const MAX_QTY = 99

// (what a held item would do for your partner, when that says more than its description)
const saysMore = (id, partner) => {
  const note = heldNote(id, partner)
  const about = (ITEMS[id].about ?? '').replace(/^Held: /, '')
  return Boolean(note) && note.toLowerCase() !== about.toLowerCase()
}

export default function PokeMart() {
  const bag = useBag()
  const partner = usePartner()
  const [line, setLine] = useState(
    'Bzzt! Welcome to the Poké Mart! Win battles in the Adventure to earn Poké Dollars. Zzt!',
  )
  const rotom = useTypewriter(line, { speed: 24 })
  const [shelf, setShelf] = useState('balls')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(null) // the item you're looking at
  const [qty, setQty] = useState(1)
  // the last purchase (or one you couldn't afford): its row pops, coins fly, the wallet shows what you spent
  const [bought, setBought] = useState(null) // { id, count, cost, key, failed }

  const league = useLeague()
  // (the Beast Ball: once you're Alola's Champion)
  const forSale = MART.filter((id) => !ITEMS[id].afterChampion || progressOf(league, ITEMS[id].afterChampion).champion)
  const shelves = SHELVES.map(([id, name, kinds, color]) => ({
    id,
    name,
    color,
    items: forSale.filter((i) => kinds.includes(ITEMS[i].kind)),
  })).filter((s) => s.items.length)
  const current = shelves.find((s) => s.id === shelf) ?? shelves[0]
  const q = query.trim().toLowerCase()
  const shown = q ? forSale.filter((id) => ITEMS[id].name.toLowerCase().includes(q)) : current.items
  const colorOf = (id) => shelves.find((s) => s.items.includes(id))?.color ?? '#6b6b6b'

  // an opened item comes into view
  useEffect(() => {
    if (open) document.querySelector('.mart-row.is-open')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [open])

  const pickShelf = (id) => {
    sfxTab()
    setShelf(id)
    setQuery('')
    setOpen(null)
  }
  const toggle = (id) => {
    sfxClick()
    setOpen(open === id ? null : id)
    setQty(1)
  }
  const most = (id) => Math.max(1, Math.min(MAX_QTY, Math.floor(bag.money / ITEMS[id].price)))

  const purchase = (id, count) => {
    const item = ITEMS[id]
    const key = Date.now()
    if (!buy(id, count)) {
      sfxGrumble()
      setBought({ id, count, cost: item.price * count, key, failed: true })
      setLine(`Zzt… you need ${formatMoney(item.price * count)} for that. Win some battles first! Bzzt!`)
      return
    }
    sfxBuy()
    buzzPhone([20, 40, 30])
    setBought({ id, count, cost: item.price * count, key, failed: false })
    setLine(`Ka-ching! Here you go: ${count} × ${item.name}! Thank you! Bzzt!`)
    setQty(1)
  }

  return (
    <section className="mart" aria-label="Poké Mart">
      <div
        className={`mart__wallet${bought ? (bought.failed ? ' is-short' : ' is-paying') : ''}`}
        key={bought?.key ?? 'wallet'}
      >
        <span className="mart__coin" aria-hidden="true">
          ₽
        </span>
        <span className="mart__money">
          <small>Poké Dollars</small>
          {formatMoney(bag.money)}
        </span>
        {bought && !bought.failed && (
          <span className="mart__spent" aria-hidden="true">
            −{formatMoney(bought.cost)}
          </span>
        )}
      </div>

      <p className="adventure__line mart__rotom" aria-live="polite">
        {rotom.shown}
      </p>

      <label className="mart-search">
        <span aria-hidden="true">🔍</span>
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setOpen(null)
          }}
          placeholder="Search every shelf"
          aria-label="Search the Poké Mart"
        />
      </label>

      <div className="mart-tabs" role="tablist" aria-label="Poké Mart shelves">
        {shelves.map((s) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={!q && current.id === s.id}
            className={`mart-tab${!q && current.id === s.id ? ' is-on' : ''}`}
            style={{ '--shelf': s.color }}
            onClick={() => pickShelf(s.id)}
            data-sfx="off"
          >
            <img src={itemSprite(s.items[0])} alt="" width="28" height="28" loading="lazy" />
            <span>{s.name}</span>
            <small>{s.items.length}</small>
          </button>
        ))}
      </div>

      <section className="mart-shelf" style={{ '--shelf': q ? '#3b0a10' : current.color }}>
        <h2 className="mart-shelf__title">
          {q ? `Search: “${query.trim()}”` : current.name}
          <span>{shown.length}</span>
        </h2>
        {!shown.length && <p className="mart-shelf__empty">Nothing on the shelves by that name. Zzt.</p>}
        <ul className={`mart-shelf__list${shown.length > 5 ? ' is-scroll' : ''}`}>
          {shown.map((id) => {
            const item = ITEMS[id]
            const have = bag.items[id] ?? 0
            const isOpen = open === id
            const afford = bag.money >= item.price
            const n = Math.min(qty, MAX_QTY)
            const total = item.price * n
            const flash = bought?.id === id
            return (
              <li
                key={flash ? `${id}-${bought.key}` : id}
                className={`mart-row${isOpen ? ' is-open' : ''}${flash ? (bought.failed ? ' is-short' : ' is-bought') : ''}`}
                style={q ? { '--shelf': colorOf(id) } : undefined}
              >
                <button
                  type="button"
                  className="mart-row__head"
                  onClick={() => toggle(id)}
                  aria-expanded={isOpen}
                  data-sfx="off"
                >
                  <img className="mart-item__icon" src={itemSprite(id)} alt="" width="34" height="34" loading="lazy" />
                  {flash && !bought.failed && (
                    <span className="mart-item__fx" aria-hidden="true">
                      <span className="mart-item__plus">+{bought.count}</span>
                      {Array.from({ length: 6 }, (_, k) => (
                        <span key={k} className="mart-item__coin" style={{ '--k': k }}>
                          ₽
                        </span>
                      ))}
                    </span>
                  )}
                  <span className="mart-row__name">
                    <b>{item.name}</b>
                    {have > 0 && <small>In your Bag: {have}</small>}
                  </span>
                  <span className={`mart-row__price${afford ? '' : ' is-short'}`}>{formatMoney(item.price)}</span>
                </button>
                {isOpen && (
                  <div className="mart-row__body">
                    <p>{item.about}</p>
                    {partner && HOLDABLE_KINDS.has(item.kind) && saysMore(id, partner) && (
                      <p className="mart-row__note">
                        For your partner: <b>{heldNote(id, partner)}</b>
                      </p>
                    )}
                    <div className="mart-buy">
                      <div className="mart-qty" role="group" aria-label="How many">
                        <button
                          type="button"
                          onClick={() => setQty(Math.max(1, n - 1))}
                          disabled={n <= 1}
                          aria-label="One fewer"
                        >
                          −
                        </button>
                        <output aria-live="polite">{n}</output>
                        <button
                          type="button"
                          onClick={() => setQty(Math.min(MAX_QTY, n + 1))}
                          disabled={n >= MAX_QTY}
                          aria-label="One more"
                        >
                          +
                        </button>
                        <button
                          type="button"
                          className="mart-qty__max"
                          onClick={() => setQty(most(id))}
                          disabled={!afford}
                        >
                          Max
                        </button>
                      </div>
                      <button
                        type="button"
                        className="mart-buy__go"
                        onClick={() => purchase(id, n)}
                        disabled={bag.money < total}
                        data-sfx="off"
                      >
                        Buy · {formatMoney(total)}
                      </button>
                    </div>
                    {bag.money < total && (
                      <small className="mart-row__short">You need {formatMoney(total - bag.money)} more.</small>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      <p className="mart__note">
        Evolution items, held items, Z-Crystals and Mega Stones are sold only here — use or give them from the Bag. No
        rare items like Master Balls.
      </p>
    </section>
  )
}
