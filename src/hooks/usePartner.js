import { useSyncExternalStore } from 'react'

import { getPartner, subscribePartner } from '../lib/partner.js'

/** Your partner Pokémon (null if not chosen yet); re-renders when it changes. */
export default function usePartner() {
  return useSyncExternalStore(subscribePartner, getPartner)
}
