import { useEffect, useState } from 'react'

import { loadMoves, movesAt } from '../lib/moves.js'
import { setPartnerMoves } from '../lib/partner.js'

/**
 * The moves your partner knows (details from PokéAPI, saved on the device): the saved ones, or —
 * the first time — the ones it would know at its level, which are then saved. null until loaded
 * (or if PokéAPI can't be reached).
 */
export default function usePartnerMoves(partner) {
  const [moves, setMoves] = useState(null)
  const key = (partner?.moves ?? []).join(',')
  const id = partner?.form ?? partner?.id // a regional form has its own moves
  const level = partner?.level
  useEffect(() => {
    if (!id) return undefined
    let alive = true
    const load = key
      ? loadMoves(key.split(','))
      : movesAt(id, level).then((list) => {
          if (list.length) setPartnerMoves(list.map((m) => m.id))
          return list
        })
    load.then((list) => alive && setMoves(list.length ? list : null)).catch(() => {})
    return () => {
      alive = false
    }
  }, [id, level, key])
  return moves
}
