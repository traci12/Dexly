import { useState } from 'react'

import AppTabBar from '../../components/AppTabBar.jsx'
import useBag from '../../hooks/useBag.js'
import { ALL_ITEMS, formatMoney, ITEMS, itemSprite } from '../../lib/bag.js'
import { sfxClick } from '../../lib/sfx.js'
import PCTabs from './PCTabs.jsx'
import '../Dex/Dex.css'
import './PartnerPC.css'
import './BagScreen.css'

// The Bag (a PC tab, #/bag): your Poké Dollars, then your items in pockets by type, like the
// games' Bag — Poké Balls, Medicine, Evolution items, Held items, Mega Stones, Z-Crystals, Tera
// Shards, Plates and Other items. A pocket with 10 or more items scrolls inside itself. Tap an
// item to read what it does.

// [id, name, the item kinds in it, the colour of its tab]
const POCKETS = [
  ['balls', 'Poké Balls', ['ball'], '#e3350d'],
  ['medicine', 'Medicine', ['heal', 'cure', 'revive'], '#3aa760'],
  ['evolution', 'Evolution Items', ['stone', 'evo', 'cable'], '#8a5cd6'],
  ['held', 'Held Items', ['held'], '#e08a00'],
  ['mega', 'Mega Stones', ['mega'], '#2a6fc9'],
  ['z', 'Z-Crystals', ['zcrystal'], '#d14b8f'],
  ['tera', 'Tera Shards', ['tera'], '#2fb3c6'],
  ['plates', 'Plates', ['plate'], '#8a6a3a'],
]
const KNOWN = new Set(POCKETS.flatMap(([, , kinds]) => kinds))
const SCROLL_AT = 10 // (a pocket with this many items scrolls)

export default function BagScreen() {
  const bag = useBag()
  const [open, setOpen] = useState(null) // the item whose description shows
  const owned = ALL_ITEMS.filter((id) => bag.items[id] > 0)
  const pockets = [
    ...POCKETS.map(([id, name, kinds, color]) => ({ id, name, color, items: owned.filter((i) => kinds.includes(ITEMS[i].kind)) })),
    { id: 'other', name: 'Other Items', color: '#6b6b6b', items: owned.filter((i) => !KNOWN.has(ITEMS[i].kind)) },
  ].filter((p) => p.items.length)
  const total = owned.reduce((n, id) => n + bag.items[id], 0)

  const toggle = (id) => {
    sfxClick()
    setOpen(open === id ? null : id)
  }

  return (
    <div className="app pc-app">
      <header className="quiz-bar">
        <h1 className="quiz-bar__title">PC</h1>
      </header>
      <main className="quiz-body pc-body">
        <PCTabs active="bag" />

        <section className="bag-page" aria-label="Bag">
          <div className="bag-page__wallet">
            <span className="bag-money__coin" aria-hidden="true">
              ₽
            </span>
            <span className="bag-page__money">
              <small>Poké Dollars</small>
              {formatMoney(bag.money)}
            </span>
            <span className="bag-page__total">
              <b>{total}</b> item{total === 1 ? '' : 's'}
            </span>
          </div>

          {!pockets.length && (
            <p className="bag-page__empty">
              Your Bag is empty. Buy items at the Poké Mart, find them on your Adventure, or get them as Mystery Gifts.
            </p>
          )}

          {pockets.map((pocket) => (
            <section key={pocket.id} className="bag-pocket" style={{ '--pocket': pocket.color }} aria-label={pocket.name}>
              <h2 className="bag-pocket__title">
                {pocket.name}
                <span>{pocket.items.length}</span>
              </h2>
              <ul className={`bag-pocket__list${pocket.items.length >= SCROLL_AT ? ' is-scroll' : ''}`}>
                {pocket.items.map((id) => {
                  const item = ITEMS[id]
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        className={`bag-row${open === id ? ' is-open' : ''}`}
                        onClick={() => toggle(id)}
                        aria-expanded={open === id}
                        data-sfx="off"
                      >
                        <img src={itemSprite(id)} alt="" width="32" height="32" loading="lazy" />
                        <span className="bag-row__name">
                          {item.name}
                          {open === id && item.about && <small>{item.about}</small>}
                        </span>
                        <span className="bag-row__count">×{bag.items[id]}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </section>
      </main>
      <AppTabBar active="pc" />
    </div>
  )
}
