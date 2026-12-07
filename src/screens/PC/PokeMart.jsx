import { useState } from 'react'

import useBag from '../../hooks/useBag.js'
import useTypewriter from '../../hooks/useTypewriter.js'
import { buy, formatMoney, ITEMS, itemSprite, MART } from '../../lib/bag.js'
import { buzzPhone } from '../../lib/buzz.js'
import { sfxBuy, sfxGrumble } from '../../lib/sfx.js'

// the Mart's sections
const SECTIONS = [
  ['everyday', 'Everyday', ['ball', 'heal', 'cure', 'revive']],
  ['evolution', 'Evolution', ['stone', 'evo', 'cable']],
  ['held', 'Held items', ['held']],
  ['z', 'Z-Crystals', ['zcrystal']],
  ['mega', 'Mega Stones', ['mega']],
  ['tera', 'Tera Shards', ['tera']],
  ['ability', 'Abilities', ['ability']],
]

const KIND_LABEL = {
  held: 'Held items',
  zcrystal: 'Z-Crystals',
  mega: 'Mega Stones',
  ball: 'Poké Balls',
  heal: 'Medicine',
  revive: 'Medicine',
  cure: 'Status medicine',
  stone: 'Evolution stones',
  evo: 'Evolution items',
  cable: 'Trade evolution',
  ability: 'Ability items',
  tera: 'Tera Shards',
}

/** The Poké Mart: spend the Poké Dollars you win in battles on everyday items. */
export default function PokeMart() {
  const bag = useBag()
  const [line, setLine] = useState('Bzzt! Welcome to the Poké Mart! Win battles in the Adventure to earn Poké Dollars. Zzt!')
  const rotom = useTypewriter(line, { speed: 24 })
  const [section, setSection] = useState('everyday')
  // the last purchase (or one you couldn't afford): its row pops, coins fly, the wallet shows what you spent
  const [bought, setBought] = useState(null) // { id, count, cost, key, failed }
  const shown = MART.filter((id) => SECTIONS.find(([key]) => key === section)[2].includes(ITEMS[id].kind))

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
  }

  return (
    <section className="mart" aria-label="Poké Mart">
      <div className={`mart__wallet${bought ? (bought.failed ? ' is-short' : ' is-paying') : ''}`} key={bought?.key ?? 'wallet'}>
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

      <div className="gen-filter mart__sections" role="group" aria-label="Poké Mart sections">
        {SECTIONS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={section === key}
            className="gen-chip"
            onClick={() => setSection(key)}
          >
            {label}
          </button>
        ))}
      </div>

      <ul className="mart__list">
        {shown.map((id, i) => {
          const item = ITEMS[id]
          const prev = i > 0 ? KIND_LABEL[ITEMS[shown[i - 1]].kind] : null
          const heading = KIND_LABEL[item.kind] !== prev ? KIND_LABEL[item.kind] : null
          const have = bag.items[id] ?? 0
          return [
            heading && (
              <li key={`h-${heading}`} className="mart__heading">
                {heading}
              </li>
            ),
            <li
              key={bought?.id === id ? `${id}-${bought.key}` : id}
              className={`mart-item${bought?.id === id ? (bought.failed ? ' is-short' : ' is-bought') : ''}`}
            >
              <img className="mart-item__icon" src={itemSprite(id)} alt="" width="30" height="30" loading="lazy" />
              {bought?.id === id && !bought.failed && (
                <span className="mart-item__fx" aria-hidden="true">
                  <span className="mart-item__plus">+{bought.count}</span>
                  {Array.from({ length: 6 }, (_, k) => (
                    <span key={k} className="mart-item__coin" style={{ '--k': k }}>
                      ₽
                    </span>
                  ))}
                </span>
              )}
              <span className="mart-item__info">
                <b>{item.name}</b>
                <span>{item.about}</span>
                <span className="mart-item__have">In your bag: {have}</span>
              </span>
              <span className="mart-item__buy">
                <span className="mart-item__price">{formatMoney(item.price)}</span>
                <button type="button" onClick={() => purchase(id, 1)} disabled={bag.money < item.price} data-sfx="off">
                  Buy
                </button>
                {(item.kind === 'ball' || item.kind === 'heal' || id.endsWith('-berry')) && (
                  <button
                    type="button"
                    className="is-five"
                    onClick={() => purchase(id, 5)}
                    disabled={bag.money < item.price * 5}
                    data-sfx="off"
                  >
                    ×5
                  </button>
                )}
              </span>
            </li>,
          ]
        })}
      </ul>
      <p className="mart__note">
        Evolution items, held items, Z-Crystals and Mega Stones are sold only here — use or give them from the PC Box. No
        rare items like Master Balls.
      </p>
    </section>
  )
}
