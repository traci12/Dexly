import { useSyncExternalStore } from 'react'

import { getBag, subscribeBag } from '../lib/bag.js'

/** Your Bag and Poké Dollars; re-renders when they change. */
export default function useBag() {
  return useSyncExternalStore(subscribeBag, getBag)
}
