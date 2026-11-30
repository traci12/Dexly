import { useSyncExternalStore } from 'react'

import { getTeam, subscribeTeam } from '../lib/team.js'

/** The current team; re-renders when it changes. */
export default function useTeam() {
  return useSyncExternalStore(subscribeTeam, getTeam)
}
