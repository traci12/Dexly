import { useEffect, useState } from 'react'

import useBag from '../hooks/useBag.js'
import { describeGift, itemSprite } from '../lib/bag.js'
import { buzzPhone } from '../lib/buzz.js'
import { sfxGift } from '../lib/sfx.js'
import './GiftToast.css'

const SHOW_MS = 3600

function message(gift) {
  const what = describeGift(gift)
  if (gift.kind === 'find') return `${gift.from} found ${what}!`
  if (gift.kind === 'prize') return `You got ${what} for winning!`
  if (gift.kind === 'quiz') return `Quiz prize! You got ${what}!`
  return gift.from ? `${gift.from} gave you ${what}!` : `You got ${what}!`
}

/** "You got …!" — pops up at the top of the phone when money or items come in. */
export default function GiftToast() {
  const bag = useBag()
  const last = bag.last
  const [hidden, setHidden] = useState(null) // the `at` of the toast that has been closed
  const [since] = useState(() => Date.now()) // only gifts that come in while the app is open

  const showing = Boolean(last) && last.at >= since && hidden !== last.at

  useEffect(() => {
    if (!showing) return undefined
    sfxGift(last.kind === 'prize')
    if (last.kind !== 'prize') buzzPhone([25, 40, 25])
    const timer = setTimeout(() => setHidden(last.at), SHOW_MS)
    return () => clearTimeout(timer)
  }, [showing, last])

  if (!showing) return null
  const icons = Object.keys(last.items ?? {})
  return (
    <button type="button" className="gift-toast" onClick={() => setHidden(last.at)} key={last.at}>
      <span className="gift-toast__icons" aria-hidden="true">
        {last.money ? <span className="gift-toast__coin">₽</span> : null}
        {icons.map((id) => (
          <img key={id} src={itemSprite(id)} alt="" width="30" height="30" />
        ))}
      </span>
      <span className="gift-toast__text">{message(last)}</span>
    </button>
  )
}
