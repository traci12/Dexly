import { useEffect, useState } from 'react'

import MusicButton from './MusicButton.jsx'
import UpdateNotice from './UpdateNotice.jsx'
import './PhoneShell.css'

const clock = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M$/i, '')

/**
 * Every screen is shown inside a smartphone emulator in Rotom Phone colours: orange-red case
 * (thicker chin at the bottom, lightning tabs on wide screens), status bar, camera island,
 * home bar and side keys, on a dark backdrop with a margin all round. The bezel is a fixed overlay, so pages keep normal
 * window scrolling underneath and simply get padding for the bezel (see the --screen-* custom
 * properties in PhoneShell.css). On wide screens a whole phone stands in the middle of the page.
 * `tone`: 'clear' (status bar over the screen's own background) or 'red'.
 */
export default function PhoneShell({ tone = 'red', homeTone = 'dark' }) {
  const [time, setTime] = useState(clock)

  useEffect(() => {
    const timer = setInterval(() => setTime(clock()), 10_000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className={`shell shell--${tone}`}>
      <div className="shell__status shell-part" aria-hidden="true">
        <span className="shell__time">{time}</span>
        <span className="shell__island" />
        <span className="shell__icons">
          <svg viewBox="0 0 18 12" width="18" height="12">
            <rect x="0" y="8" width="3" height="4" rx="1" />
            <rect x="5" y="5.5" width="3" height="6.5" rx="1" />
            <rect x="10" y="3" width="3" height="9" rx="1" />
            <rect x="15" y="0" width="3" height="12" rx="1" />
          </svg>
          <svg viewBox="0 0 16 12" width="16" height="12">
            <path d="M8 11.5 5.6 9a3.4 3.4 0 0 1 4.8 0z" />
            <path d="M3.4 6.8a6.5 6.5 0 0 1 9.2 0l-1.4 1.4a4.5 4.5 0 0 0-6.4 0z" />
            <path d="M1.2 4.6a9.6 9.6 0 0 1 13.6 0l-1.4 1.4a7.6 7.6 0 0 0-10.8 0z" />
          </svg>
          <span className="shell__battery">
            <span />
          </span>
        </span>
      </div>

      <span className={`shell__home shell__home--${homeTone} shell-part`} aria-hidden="true" />
      <div className="shell__music shell-part">
        <MusicButton />
      </div>
      {/* Rotom tells you when a new version of Dexly is ready (quicker on the start screen) */}
      <UpdateNotice seconds={tone === 'clear' ? 3 : 8} />

      {/* The phone body, drawn over everything with a screen-shaped hole */}
      <div className="shell__bezel shell-part" aria-hidden="true">
        <span className="shell__speaker" />
        <svg className="shell__tab shell__tab--top" viewBox="0 0 30 40">
          <path d="M3 40V24l10 3-4-19 16-8-5 15 9-2-11 27z" />
        </svg>
        <svg className="shell__tab shell__tab--bottom" viewBox="0 0 30 40">
          <path d="M3 40V24l10 3-4-19 16-8-5 15 9-2-11 27z" />
        </svg>
        <span className="shell__chin">Dexly</span>
      </div>
      <span className="shell__key shell__key--power shell-part" aria-hidden="true" />
      <span className="shell__key shell__key--vol-up shell-part" aria-hidden="true" />
      <span className="shell__key shell__key--vol-down shell-part" aria-hidden="true" />
    </div>
  )
}
