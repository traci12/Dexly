import useBag from '../../hooks/useBag.js'
import { navigate } from '../../hooks/useHashRoute.js'
import { formatMoney, ITEMS, itemSprite, takeHeld, unlockHeldSlot } from '../../lib/bag.js'
import { HELD_SLOTS, heldIds, heldLimit, isExperimentchu, slotReady } from '../../lib/held.js'
import { heldNote } from '../../lib/heldNote.js'
import { sfxBuy, sfxGift, sfxGrumble } from '../../lib/sfx.js'

/**
 * What your partner holds into battle (up to 6 items) (PC Box card). An empty slot opens the Bag
 * (#/bag/hold) to choose what it holds.
 */
export default function HeldItem({ partner }) {
  const bag = useBag()
  const held = heldIds(partner)
  const limit = heldLimit(partner)
  const special = isExperimentchu(partner)
  const note = (id) => heldNote(id, partner)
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
              <button
                key={i}
                type="button"
                className="held-slot is-empty"
                onClick={() => navigate('/bag/hold')}
                aria-label="Give an item from the Bag"
              >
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
    </div>
  )
}
