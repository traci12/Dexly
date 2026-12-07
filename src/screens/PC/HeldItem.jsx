import { useState } from 'react'

import useBag from '../../hooks/useBag.js'
import { giveHeld, HOLDABLE_KINDS, ITEMS, itemSprite, ALL_ITEMS, takeHeld } from '../../lib/bag.js'
import { gmaxOf } from '../../lib/gmax.js'
import { heldIds, heldLimit, isExperimentchu, megaFits } from '../../lib/held.js'
import { masteryFits } from '../../lib/mastery.js'
import { TERAPAGOS } from '../../lib/tera.js'
import { savedDexStats } from '../../lib/dexStats.js'
import { partnerName } from '../../lib/partner.js'
import { sfxGift } from '../../lib/sfx.js'

const KIND_NOTE = { zcrystal: 'Z-Crystal', mega: 'Mega Stone', held: 'Held item', tera: 'Tera Shard' }

/** What your partner holds into battle (up to 6 items), and giving it more from your Bag (PC Box card). */
export default function HeldItem({ partner }) {
  const bag = useBag()
  const [open, setOpen] = useState(false)
  const held = heldIds(partner)
  const limit = heldLimit(partner)
  const holdable = ALL_ITEMS.filter((id) => HOLDABLE_KINDS.has(ITEMS[id].kind) && bag.items[id] && !held.includes(id))
  const name = partnerName(partner)
  const special = isExperimentchu(partner)

  // a Mega Stone only works for its own Pokémon (and not a regional form)
  const note = (id) => {
    const item = ITEMS[id]
    if (!item) return ''
    if (item.kind === 'mega') return megaFits(item, partner) ? 'Can Mega Evolve!' : `Not for ${name}`
    if (item.kind === 'tera' && partner.id === TERAPAGOS && item.teraType !== 'stellar')
      return 'Terapagos can only Terastallize with the Stellar Tera Shard'
    if (item.kind === 'tera') return `Can Terastallize into the ${item.teraType[0].toUpperCase()}${item.teraType.slice(1)} type!`
    if (item.effect === 'seed-of-mastery')
      return special || masteryFits(savedDexStats(), partner) ? 'Can use Strong Style and Agile Style!' : 'Only for Hisuian Pokémon'
    if (item.effect === 'max-soup')
      return gmaxOf(partner) ? 'Can Gigantamax! (once per battle, for 3 moves)' : special ? 'Can Dynamax! (once per battle, for 3 moves)' : `${name} has no Gigantamax form`
    return item.about.replace(/^Held: /, '')
  }
  const megaAndSoup = held.some((id) => ITEMS[id]?.kind === 'mega') && held.some((id) => ITEMS[id]?.effect === 'max-soup')

  return (
    <div className="held">
      <span className="partner-moves__title">
        Held items <small className="held__count">{held.length}/{limit}</small>
      </span>
      {held.length === 0 && <span className="held__none">Nothing</span>}
      {held.map((id) => (
        <div key={id} className="held__row">
          <span className="held__item">
            <img src={itemSprite(id)} alt="" width="30" height="30" />
            <span>
              <b>{ITEMS[id]?.name ?? id}</b>
              <small>{note(id)}</small>
            </span>
          </span>
          <button type="button" className="held__btn" onClick={() => takeHeld(id)}>
            Take
          </button>
        </div>
      ))}
      {megaAndSoup && (
        <p className="held__hint">
          {special
            ? 'Experimentchu can Mega Evolve and Dynamax in the same battle — and stack every gimmick.'
            : 'With a Mega Stone and Max Soup it can Mega Evolve or Gigantamax in a battle — one or the other.'}
        </p>
      )}
      {held.length < limit && (
        <button type="button" className="held__btn is-give held__add" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? 'Close' : '+ Give an item'}
        </button>
      )}
      {open && held.length < limit && (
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
