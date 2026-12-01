import { useEffect } from 'react'

import { maybePartnerFind } from '../lib/bag.js'
import { getPartner, partnerName } from '../lib/partner.js'

const EVERY = 2 * 60 * 1000

/**
 * While Dexly is open, your partner pokes around and now and then finds something — money, a
 * Poké Ball, a Potion… (up to 5 a day, at least 40 minutes apart; see lib/bag.js).
 */
export default function usePartnerFinds() {
  useEffect(() => {
    const look = () => {
      const partner = getPartner()
      if (!partner || document.visibilityState !== 'visible') return
      maybePartnerFind(partnerName(partner), 0.12)
    }
    const timer = setInterval(look, EVERY)
    return () => clearInterval(timer)
  }, [])
}
