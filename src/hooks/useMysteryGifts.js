import { useSyncExternalStore } from 'react'

import { getMysteryGifts, subscribeMysteryGifts } from '../lib/mysteryGift.js'

/** Which Mystery Gifts you've received; re-renders when it changes. */
export default function useMysteryGifts() {
  return useSyncExternalStore(subscribeMysteryGifts, getMysteryGifts)
}
