import { useEffect, useState } from 'react'

import { timeOfDay } from '../lib/evolution.js'

/** 'day' or 'night' by your device's clock, updated every minute. */
export default function useTimeOfDay() {
  const [time, setTime] = useState(() => timeOfDay())
  useEffect(() => {
    const timer = setInterval(() => setTime(timeOfDay()), 60 * 1000)
    return () => clearInterval(timer)
  }, [])
  return time
}
