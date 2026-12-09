import { useEffect, useRef, useState } from 'react'

import { navigate } from '../hooks/useHashRoute.js'
import { buzzPhone } from '../lib/buzz.js'
import { useCloud } from '../lib/cloud.js'
import { battleReady, checkInbox, useFriends } from '../lib/friends.js'
import { sfxZap } from '../lib/sfx.js'
import './FriendAlerts.css'

const EVERY = 12_000 // (how often the inbox is checked while the app is open and on screen)
const WAITING = 4_000 // (…while a challenge you sent waits for an answer: you're taken to the battle)

const line = (a) => {
  const who = a.profile?.name || 'A Trainer'
  if (a.kind === 'request') return [`${who} sent you a friend request!`, 'Tap to answer']
  if (a.kind === 'challenge') return [`${who} challenges you to a battle! ⚔️`, 'Tap to accept']
  if (a.kind === 'ready') return [`${who} accepted your challenge!`, 'Tap to join the live battle']
  if (a.kind === 'accepted') return [`${who} accepted your friend request!`, 'You’re friends now']
  return [`${who} battled your team — ${a.won ? 'your team won!' : 'they won!'}`, 'Tap to see your friends']
}

/**
 * Friend news while the app is open: signed in, Dexly checks your inbox every few seconds (and when
 * you come back to the app), so a friend request, a challenge or a battle result shows up on its
 * own — a Rotom notice at the top of the screen (tap it for the Friends tab), and the Friends tab
 * updates by itself.
 */
export default function FriendAlerts() {
  const { session } = useCloud()
  const on = Boolean(session?.verified)
  const [queue, setQueue] = useState([])
  const busy = useRef(false)
  const waiting = useFriends().challenged.length > 0

  useEffect(() => {
    if (!on) return undefined
    const check = async () => {
      if (busy.current || document.visibilityState !== 'visible') return
      busy.current = true
      try {
        const alerts = await checkInbox()
        if (alerts.length) setQueue((q) => [...q, ...alerts.map((a) => ({ ...a, key: `${Date.now()}-${Math.random()}` }))])
      } catch {
        // (offline: next time)
      } finally {
        busy.current = false
      }
    }
    const first = setTimeout(check, 1500)
    const timer = setInterval(check, waiting ? WAITING : EVERY)
    const back = () => document.visibilityState === 'visible' && check()
    document.addEventListener('visibilitychange', back)
    return () => {
      clearTimeout(first)
      clearInterval(timer)
      document.removeEventListener('visibilitychange', back)
    }
  }, [on, waiting])

  const shown = queue[0] ?? null
  // each notice: a zap and a buzz, then it goes after a few seconds
  useEffect(() => {
    if (!shown) return undefined
    sfxZap(0.8)
    buzzPhone([40, 40, 40])
    const timer = setTimeout(() => setQueue((q) => q.slice(1)), 6000)
    return () => clearTimeout(timer)
  }, [shown?.key]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!shown) return null
  const [title, sub] = line(shown)
  return (
    <button
      key={shown.key}
      type="button"
      className="friend-alert"
      role="status"
      onClick={async () => {
        setQueue((q) => q.slice(1))
        // your challenge accepted: straight to the live battle
        if (shown.kind === 'ready' && shown.profile?.match) {
          const ok = await battleReady(shown.profile).catch(() => false)
          navigate(ok ? '/adventure' : '/friends')
        } else navigate('/friends')
      }}
    >
      <span className="friend-alert__icon" aria-hidden="true">
        {shown.kind === 'challenge' || shown.kind === 'ready' || shown.kind === 'result' ? '⚔️' : '👥'}
      </span>
      <span>
        <b>{title}</b>
        <small>{sub}</small>
      </span>
    </button>
  )
}
