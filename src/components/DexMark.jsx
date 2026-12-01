// A small mark for your Pokédex progress: a Poké Ball if you've caught that Pokémon, an eye if
// you've only seen it.
export default function DexMark({ status, size = 14, label = true }) {
  if (!status) return null
  const title = status === 'caught' ? 'Caught' : 'Seen'
  return (
    <span className={`dex-mark dex-mark--${status}`} title={title} aria-label={label ? title : undefined} role="img">
      {status === 'caught' ? (
        <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true">
          <circle cx="8" cy="8" r="7" fill="#fff" stroke="#3b0a10" strokeWidth="1.6" />
          <path d="M1 8a7 7 0 0 1 14 0z" fill="#e3350d" stroke="#3b0a10" strokeWidth="1.6" />
          <path d="M1 8h14" stroke="#3b0a10" strokeWidth="1.6" />
          <circle cx="8" cy="8" r="2.3" fill="#fff" stroke="#3b0a10" strokeWidth="1.5" />
        </svg>
      ) : (
        <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true">
          <path d="M1 8s2.6-4.8 7-4.8S15 8 15 8s-2.6 4.8-7 4.8S1 8 1 8z" fill="#fff" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="8" cy="8" r="2.4" fill="currentColor" />
        </svg>
      )}
    </span>
  )
}
