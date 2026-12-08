import { useState } from 'react'

import useBag from '../../hooks/useBag.js'
import { formatMoney, giveHeld, HOLDABLE_KINDS, ITEMS, itemSprite, ALL_ITEMS, takeHeld, unlockHeldSlot } from '../../lib/bag.js'
import { gmaxOf } from '../../lib/gmax.js'
import { HELD_SLOTS, heldIds, heldLimit, isExperimentchu, megaFits, slotReady } from '../../lib/held.js'
import { masteryFits } from '../../lib/mastery.js'
import { TERAPAGOS } from '../../lib/tera.js'
import { savedDexStats } from '../../lib/dexStats.js'
import { partnerName } from '../../lib/partner.js'
import { sfxBuy, sfxGift, sfxGrumble } from '../../lib/sfx.js'

const KIND_NOTE = { zcrystal: 'Z-Crystal', mega: 'Mega Stone', held: 'Held item', tera: 'Tera Shard', plate: 'Plate' }

/** What your partner holds into battle (up to 6 items), and giving it more from your Bag (PC Box card). */
export default function HeldItem({ partner }) {
  const bag = useBag()
  const [open, setOpen] = useState(false)
  const held = heldIds(partner)
  const limit = heldLimit(partner)
  // (one Plate at a time: with one held, the others wait in the Bag)
  const holdsPlate = held.some((id) => ITEMS[id]?.kind === 'plate')
  const holdable = ALL_ITEMS.filter(
    (id) => HOLDABLE_KINDS.has(ITEMS[id].kind) && bag.items[id] && !held.includes(id) && !(holdsPlate && ITEMS[id].kind === 'plate'),
  )
  const name = partnerName(partner)
  const special = isExperimentchu(partner)

  // a Mega Stone only works for its own Pokémon (and not a regional form)
  const note = (id) => {
    const item = ITEMS[id]
    if (!item) return ''
    if (item.kind === 'plate')
      return partner.id === 493
        ? `Arceus becomes ${item.plateType[0].toUpperCase()}${item.plateType.slice(1)} type in battle!`
        : 'Only Arceus can use a Plate'
    if (item.kind === 'mega') return megaFits(item, partner) ? 'Can Mega Evolve!' : `Not for ${name}`
    if (item.kind === 'tera' && partner.id === TERAPAGOS && item.teraType !== 'stellar')
      return 'Terapagos can only Terastallize with the Stellar Tera Shard'
    if (item.kind === 'tera') return `Can Terastallize into the ${item.teraType[0].toUpperCase()}${item.teraType.slice(1)} type!`
    if (item.effect === 'seed-of-mastery')
      return special || masteryFits(savedDexStats(), partner) ? 'Can use Strong Style and Agile Style!' : 'Only for Hisuian Pokémon'
    if (item.effect === 'max-soup')
      return gmaxOf(partner) ? 'Can Gigantamax! (once per battle, for 3 moves)' : special ? 'Can Dynamax! (once per battle, for 3 moves)' : `${name} has no Gigantamax form`
    const about = item.about.replace(/^Held: /, '')
    return about[0].toUpperCase() + about.slice(1)
  }
  const megaAndSoup = held.some((id) => ITEMS[id]?.kind === 'mega') && held.some((id) => ITEMS[id]?.effect === 'max-soup')

  const unlock = () => {
    const paying = HELD_SLOTS[limit]?.need === 'money'
    if (!unlockHeldSlot()) return sfxGrumble()
    if (paying) sfxBuy()
    sfxGift()
  }

  return (
    <div className="held">
      <span className="partner-moves__title">
        Held items <small className="held__count">{held.length}/{limit}</small>
      </span>
      <div className="held__slots">
        {HELD_SLOTS.map((slot, i) => {
          const id = held[i]
          // an open slot: its item (tap to take it back) or empty (tap to give one)
          if (i < limit)
            return id ? (
              <div key={i} className="held-slot is-filled">
                <img src={itemSprite(id)} alt="" width="34" height="34" />
                <span className="held-slot__name">{ITEMS[id]?.name ?? id}</span>
                <small className="held-slot__note" title={note(id)}>
                  {note(id)}
                </small>
                <button type="button" className="held-slot__take" onClick={() => takeHeld(id)} aria-label={`Take ${ITEMS[id]?.name ?? id}`}>
                  Take
                </button>
              </div>
            ) : (
              <button key={i} type="button" className="held-slot is-empty" onClick={() => setOpen(true)} aria-label="Give an item">
                <span className="held-slot__plus">+</span>
                <span className="held-slot__name">Empty</span>
              </button>
            )
          // a locked slot: blue when its requirement is met (tap to unlock — only the next one),
          // red with a lock when it isn't
          const ready = slotReady(partner, i, bag.money)
          const next = i === limit
          return ready && next ? (
            <button key={i} type="button" className="held-slot is-ready" onClick={unlock}>
              <span className="held-slot__lock">🔓</span>
              <span className="held-slot__name">Unlock!</span>
              <small>{slot.need === 'money' ? `Pay ${formatMoney(slot.cost)}` : slot.label}</small>
            </button>
          ) : (
            <div key={i} className={`held-slot is-locked${ready ? ' is-met' : ''}`} title={slot.label}>
              <span className="held-slot__lock">🔒</span>
              <span className="held-slot__name">Slot {i + 1}</span>
              <small>{ready ? `${slot.label} ✓ — open slot ${limit + 1} first` : slot.label}</small>
            </div>
          )
        })}
      </div>
      {megaAndSoup && (
        <p className="held__hint">
          {special
            ? 'Experimentchu can Mega Evolve and Dynamax in the same battle — and stack every gimmick.'
            : 'With a Mega Stone and Max Soup it can Mega Evolve or Gigantamax in a battle — one or the other.'}
        </p>
      )}
      {open && held.length < limit && (
        <div className="held__pick">
          <button type="button" className="held__btn held__close" onClick={() => setOpen(false)}>
            Close
          </button>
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
