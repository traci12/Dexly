import { useSyncExternalStore } from 'react'

import { getTeamOptions, subscribeTeamOptions } from '../lib/team.js'

/** My Team's options ({ legendary, mythical }); re-renders when they change. */
export default function useTeamOptions() {
  return useSyncExternalStore(subscribeTeamOptions, getTeamOptions)
}
