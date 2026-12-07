import { useSyncExternalStore } from 'react'

import { getTrainerStats, subscribeTrainerStats } from '../lib/trainerStats.js'

/** Your Trainer record (lib/trainerStats.js); re-renders when it changes. */
export default function useTrainerStats() {
  return useSyncExternalStore(subscribeTrainerStats, getTrainerStats)
}
