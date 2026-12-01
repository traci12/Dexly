import { useSyncExternalStore } from 'react'

import { getBox, subscribeBox } from '../lib/partner.js'

/** The Pokémon in your PC Box (caught ones); re-renders when it changes. */
export default function useBox() {
  return useSyncExternalStore(subscribeBox, getBox)
}
