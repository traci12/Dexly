import { useEffect, useState } from 'react'

import { getTeam, subscribeTeam } from '../lib/team.js'

/** The current team; re-renders when it changes. */
export default function useTeam() {
  const [team, setTeam] = useState(getTeam)
  useEffect(() => subscribeTeam(setTeam), [])
  return team
}
