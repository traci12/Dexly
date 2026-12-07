// The move category icon, like the games: physical (an orange burst), special (blue rings),
// status (a grey swirl).
const LABEL = { physical: 'Physical', special: 'Special', status: 'Status' }

export default function CategoryIcon({ category, size = 16 }) {
  const kind = LABEL[category] ? category : 'status'
  return (
    <span className={`cat-icon cat-icon--${kind}`} title={LABEL[kind]} role="img" aria-label={LABEL[kind]}>
      <svg viewBox="0 0 20 20" width={size} height={size} aria-hidden="true">
        {kind === 'physical' && (
          <>
            <rect width="20" height="20" rx="5" fill="#f06a2c" />
            <path
              d="M10 2.5l1.7 4.1 4.3-1.6-1.9 4.1 4.1 1.9-4.3 1.2 1.2 4.4-4-2.1-1.9 4.1-1-4.4-4.3 1.2 2.3-3.8-4-2 4.4-0.8-1.1-4.4 3.9 2.3z"
              fill="#ffe08a"
              stroke="#fff6d8"
              strokeWidth="0.6"
            />
          </>
        )}
        {kind === 'special' && (
          <>
            <rect width="20" height="20" rx="5" fill="#3d6bd9" />
            <circle cx="10" cy="10" r="6.2" fill="none" stroke="#bfe1ff" strokeWidth="1.8" />
            <circle cx="10" cy="10" r="3.4" fill="none" stroke="#fff" strokeWidth="1.6" />
            <circle cx="10" cy="10" r="1.1" fill="#fff" />
          </>
        )}
        {kind === 'status' && (
          <>
            <rect width="20" height="20" rx="5" fill="#8c8c99" />
            <circle cx="10" cy="10" r="6" fill="none" stroke="#f1f1f4" strokeWidth="1.6" />
            <path d="M10 4a3 3 0 0 1 0 6a3 3 0 0 0 0 6" fill="none" stroke="#f1f1f4" strokeWidth="1.6" />
          </>
        )}
      </svg>
    </span>
  )
}
