import { useState } from 'react'

import useBag from '../../hooks/useBag.js'
import { giveHeld, HOLDABLE_KINDS, ITEMS, itemSprite, ALL_ITEMS, takeHeld } from '../../lib/bag.js'
import { gmaxOf } from '../../lib/gmax.js'
import { megaFits } from '../../lib/held.js'
import { masteryFits } from '../../lib/mastery.js'
import { TERAPAGOS } from '../../lib/tera.js'
import { savedDexStats } from '../../lib/dexStats.js'
import { partnerName } from '../../lib/partner.js'
import { sfxGift } from '../../lib/sfx.js'

const KIND_NOTE = { zcrystal: 'Z-Crystal', mega: 'Mega Stone', held: 'Held item', tera: 'Tera Shard' }

/** What your partner holds into battle, and giving it something from your Bag (PC Box card). */
export default function HeldItem({ partner }) {
  const bag = useBag()
  const [open, setOpen] = useState(false)
  const held = partner.held ? ITEMS[partner.held] : null
  const holdable = ALL_ITEMS.filter((id) => HOLDABLE_KINDS.has(ITEMS[id].kind) && bag.items[id])
  const name = partnerName(partner)

  // a Mega Stone only works for its own Pokémon (and not a regional form)
  const note = (id) => {
    const item = ITEMS[id]
    if (item.kind === 'mega') return megaFits(item, partner) ? 'Can Mega Evolve!' : `Not for ${name}`
    if (item.kind === 'tera' && partner.id === TERAPAGOS && item.teraType !== 'stellar')
      return 'Terapagos can only Terastallize with the Stellar Tera Shard'
    if (item.kind === 'tera') return `Can Terastallize into the ${item.teraType[0].toUpperCase()}${item.teraType.slice(1)} type!`
    if (item.effect === 'seed-of-mastery')
      return masteryFits(savedDexStats(), partner) ? 'Can use Strong Style and Agile Style!' : 'Only for Hisuian Pokémon'
    if (item.effect === 'max-soup') return gmaxOf(partner) ? 'Can Gigantamax! (once per battle, for 3 moves)' : `${name} has no Gigantamax form`
    return item.about.replace(/^Held: /, '')
  }

  return (
    <div className="held">
      <span className="partner-moves__title">Held item</span>
      <div className="held__row">
        {held ? (
          <span className="held__item">
            <img src={itemSprite(partner.held)} alt="" width="30" height="30" />
            <span>
              <b>{held.name}</b>
              <small>{note(partner.held)}</small>
            </span>
          </span>
        ) : (
          <span className="held__none">Nothing</span>
        )}
        {held && (
          <button type="button" className="held__btn" onClick={() => takeHeld()}>
            Take
          </button>
        )}
        <button type="button" className="held__btn is-give" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? 'Close' : held ? 'Swap' : 'Give'}
        </button>
      </div>
      {open && (
        <div className="held__pick">
          {holdable.length === 0 && (
            <p className="held__empty">No held items in your Bag — the Poké Mart sells them (Held items, Z-Crystals, Mega Stones).</p>
          )}
          {holdable.map((id) => (
            <button
              key={id}
              type="button"
              className="bag-item"
              onClick={() => {
                if (giveHeld(id)) {
                  sfxGift(true)
                  setOpen(false)
                }
              }}
            >
              <img src={itemSprite(id)} alt="" width="30" height="30" />
              <span>
                {ITEMS[id].name} <small className="held__kind">{KIND_NOTE[ITEMS[id].kind]}</small>
                <small className="held__note">{note(id)}</small>
              </span>
              <small>×{bag.items[id]}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
