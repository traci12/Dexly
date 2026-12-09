import { useEffect, useState } from 'react'

import AppTabBar from '../../components/AppTabBar.jsx'
import useBag from '../../hooks/useBag.js'
import { goBack } from '../../hooks/useHashRoute.js'
import usePartner from '../../hooks/usePartner.js'
import { ALL_ITEMS, EVOLUTION_KINDS, formatMoney, giveHeld, HOLDABLE_KINDS, ITEMS, itemSprite } from '../../lib/bag.js'
import { loadDexStats, savedDexStats } from '../../lib/dexStats.js'
import { heldLimit, heldIds } from '../../lib/held.js'
import { canHold, heldNote } from '../../lib/heldNote.js'
import { useLeague } from '../../lib/league.js'
import { partnerName, starterType } from '../../lib/partner.js'
import { sfxClick, sfxGift, sfxGrumble } from '../../lib/sfx.js'
import { tmsOf } from '../../lib/tms.js'
import PCTabs from './PCTabs.jsx'
import TmCase from './TmCase.jsx'
import { applyEvolutionItem, evolutionWith, useEvolving } from '../../lib/evolveScene.js'
import { EvolveSceneHost } from './EvolveItems.jsx'
import '../Dex/Dex.css'
import './PartnerPC.css'
import './BagScreen.css'

// The Bag (a PC tab, #/bag): your Poké Dollars, then your items in pockets by type, like the
// games' Bag — Poké Balls, Medicine, Evolution items, Held items, Mega Stones, Z-Crystals, Tera
// Shards, Plates and Other items — and your TMs (teach them to your partner). A pocket with 10 or
// more items scrolls inside itself. Tap an item to read what it does; a holdable one can be given
// to your partner to hold. From an empty held slot on the partner's card, the Bag opens to choose
// (#/bag/hold): just the items it can hold, and giving one goes back to the PC.

// [id, name, the item kinds in it, the colour of its tab]
const POCKETS = [
  ['balls', 'Poké Balls', ['ball', 'hisui-ball'], '#e3350d'],
  ['medicine', 'Medicine', ['heal', 'cure', 'revive'], '#3aa760'],
  ['evolution', 'Evolution Items', ['stone', 'evo', 'cable'], '#8a5cd6'],
  ['held', 'Held Items', ['held'], '#e08a00'],
  ['mega', 'Mega Stones', ['mega'], '#2a6fc9'],
  ['z', 'Z-Crystals', ['zcrystal'], '#d14b8f'],
  ['tera', 'Tera Shards', ['tera'], '#2fb3c6'],
  ['plates', 'Plates', ['plate'], '#8a6a3a'],
  ['training', 'Training', ['training'], '#c98a00'],
]
const KNOWN = new Set(POCKETS.flatMap(([, , kinds]) => kinds))
const SCROLL_AT = 10 // (a pocket with this many items scrolls)

export default function BagScreen() {
  const bag = useBag()
  const partner = usePartner()
  const league = useLeague()
  const [open, setOpen] = useState(null) // the item whose description shows
  const [line, setLine] = useState(null) // "Gyarados is now holding…"
  const [dexStats, setDexStats] = useState(savedDexStats)
  const evolving = useEvolving()
  useEffect(() => {
    if (dexStats) return undefined
    let alive = true
    loadDexStats()
      .then((data) => alive && setDexStats(data))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [dexStats])
  // choosing what your partner holds (from its card's empty held slot)
  const holding = window.location.hash === '#/bag/hold' && Boolean(partner)
  const name = partner ? partnerName(partner) : ''
  const owned = ALL_ITEMS.filter((id) => bag.items[id] > 0 && (!holding || HOLDABLE_KINDS.has(ITEMS[id].kind)))
  const tms = partner ? tmsOf(league, starterType()) : []
  const full = partner ? heldIds(partner).length >= heldLimit(partner) : true
  const pockets = [
    ...POCKETS.map(([id, name, kinds, color]) => ({
      id,
      name,
      color,
      items: owned.filter((i) => kinds.includes(ITEMS[i].kind)),
    })),
    { id: 'other', name: 'Other Items', color: '#6b6b6b', items: owned.filter((i) => !KNOWN.has(ITEMS[i].kind)) },
  ].filter((p) => p.items.length)
  const total = owned.reduce((n, id) => n + bag.items[id], 0)

  // an opened item comes into view (inside a scrolling pocket too)
  useEffect(() => {
    if (open)
      document
        .querySelector('.bag-row.is-open')
        ?.parentElement?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [open])

  const toggle = (id) => {
    sfxClick()
    setOpen(open === id ? null : id)
  }
  const give = (id) => {
    if (!giveHeld(id)) return sfxGrumble()
    sfxGift(true)
    setOpen(null)
    if (holding) goBack('/pc')
    else setLine(`${name} is now holding the ${ITEMS[id].name}!`)
  }
  // an evolution item on your partner: it evolves, with the scene
  const evolveOn = (id) => {
    const evo = evolutionWith(dexStats, id, partner)
    if (!applyEvolutionItem(dexStats, id, partner)) return sfxGrumble()
    setOpen(null)
    setLine(`${name} evolved into ${evo.label ?? evo.name} with the ${ITEMS[id].name}!`)
  }
  // why it can't be given (or null when it can)
  const whyNot = (id) =>
    !partner
      ? 'Choose a partner first'
      : heldIds(partner).includes(id)
        ? `${name} is already holding one`
        : full
          ? `${name}'s held slots are full — take an item back first`
          : !canHold(id, partner)
            ? 'It can hold only one Plate at a time'
            : null

  return (
    <div className="app pc-app">
      <header className="quiz-bar">
        <h1 className="quiz-bar__title">PC</h1>
      </header>
      <main className="quiz-body pc-body">
        <PCTabs active="bag" />

        <section className="bag-page" aria-label="Bag">
          {holding && (
            <div className="bag-page__choose">
              <span>
                Choose an item for <b>{name}</b> to hold
              </span>
              <button type="button" onClick={() => goBack('/pc')}>
                Cancel
              </button>
            </div>
          )}
          {line && <p className="bag-page__line">{line}</p>}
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

          {!pockets.length && holding && (
            <p className="bag-page__empty">
              No items to hold in your Bag — the Poké Mart sells them (Held Items, Z-Crystals, Mega Stones).
            </p>
          )}
          {!pockets.length && !holding && (
            <p className="bag-page__empty">
              Your Bag is empty. Buy items at the Poké Mart, find them on your Adventure, or get them as Mystery Gifts.
            </p>
          )}

          {pockets.map((pocket) => (
            <section
              key={pocket.id}
              className="bag-pocket"
              style={{ '--pocket': pocket.color }}
              aria-label={pocket.name}
            >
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
                          {open === id &&
                            item.about &&
                            !HOLDABLE_KINDS.has(item.kind) &&
                            !EVOLUTION_KINDS.has(item.kind) && <small>{item.about}</small>}
                        </span>
                        <span className="bag-row__count">×{bag.items[id]}</span>
                      </button>
                      {open === id && partner && EVOLUTION_KINDS.has(item.kind) && (
                        <div className="bag-row__give">
                          <small>{item.about}</small>
                          {(() => {
                            const evo = evolutionWith(dexStats, id, partner)
                            return evo ? (
                              <button type="button" onClick={() => evolveOn(id)} disabled={evolving}>
                                Use on {name} → {evo.label ?? evo.name}
                              </button>
                            ) : (
                              <small className="bag-row__why">
                                {dexStats ? `It won’t have any effect on ${name}.` : 'Checking…'}
                              </small>
                            )
                          })()}
                        </div>
                      )}
                      {open === id && partner && HOLDABLE_KINDS.has(item.kind) && (
                        <div className="bag-row__give">
                          <small>{heldNote(id, partner)}</small>
                          {whyNot(id) ? (
                            <small className="bag-row__why">{whyNot(id)}</small>
                          ) : (
                            <button type="button" onClick={() => give(id)}>
                              Give to {name}
                            </button>
                          )}
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}

          {!holding && partner && (
            <section className="bag-pocket" style={{ '--pocket': '#4a5b8c' }} aria-label="TMs">
              <h2 className="bag-pocket__title">
                TMs
                <span>{tms.length}</span>
              </h2>
              <div className="bag-pocket__tms">
                <p className="bag-pocket__hint">Tap a TM to teach it to {name}. TMs never run out.</p>
                <TmCase partner={partner} bare />
              </div>
            </section>
          )}
        </section>
      </main>
      <EvolveSceneHost />
      <AppTabBar active="pc" />
    </div>
  )
}
