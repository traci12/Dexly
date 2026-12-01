import { useSyncExternalStore } from 'react'

import { getDexProgress, subscribeDexProgress } from '../lib/dexProgress.js'

/** Seen / caught species in your Pokédex; re-renders when it changes. */
export default function useDexProgress() {
  return useSyncExternalStore(subscribeDexProgress, getDexProgress)
}
