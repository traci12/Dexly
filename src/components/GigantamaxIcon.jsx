import { useId } from 'react'

/** The Gigantamax mark: a red Dynamax cloud with a swirl of energy (for the Gigantamax button). */
export default function GigantamaxIcon({ size = 30 }) {
  const id = useId()
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${id}-g`} cx="45%" cy="35%" r="70%">
          <stop offset="0" stopColor="#ffd0de" />
          <stop offset="0.45" stopColor="#ff3b78" />
          <stop offset="1" stopColor="#9c0638" />
        </radialGradient>
      </defs>
      <path
        d="M7 24.5c-3.2 0-5-2.3-5-4.8 0-2.6 2-4.6 4.6-4.7C7 10.6 10.3 7.5 14.3 7.5c2.8 0 5.2 1.5 6.5 3.8.6-.2 1.2-.3 1.9-.3 3.6 0 6.3 2.8 6.3 6.3 0 4-3 7.2-7 7.2H7z"
        fill={`url(#${id}-g)`}
        stroke="#3b0a10"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M11 19.5c0-3 2.4-5.2 5.2-5.2 2.4 0 4.2 1.8 4.2 4 0 1.8-1.4 3.2-3.2 3.2-1.4 0-2.4-1-2.4-2.3 0-1 .8-1.8 1.8-1.8"
        fill="none"
        stroke="#fff"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="24.5" cy="5" r="1.6" fill="#ff3b78" stroke="#3b0a10" strokeWidth="0.8" />
      <circle cx="28" cy="9" r="1.1" fill="#ff3b78" stroke="#3b0a10" strokeWidth="0.7" />
    </svg>
  )
}
