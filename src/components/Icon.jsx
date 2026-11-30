// Small inline icons (stroke-based, inherit currentColor).
const paths = {
  back: <path d="M15 18l-6-6 6-6" />,
  prev: <path d="M15 18l-6-6 6-6" />,
  next: <path d="M9 18l6-6-6-6" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </>
  ),
  sound: (
    <>
      <path d="M11 5L6 9H3v6h3l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 010 7" />
      <path d="M18.5 5.5a9 9 0 010 13" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6L6 18" />,
  // Original glyphs (not the games' logos): a faceted gem for Mega, outward arrows for Gigantamax.
  mega: (
    <>
      <path d="M12 3l7 6-7 12-7-12z" />
      <path d="M5 9h14M9.5 9L12 21l2.5-12M9.5 9L12 3l2.5 6" />
    </>
  ),
  gmax: (
    <>
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
      <path d="M8 8l3 3M16 8l-3 3M8 16l3-3M16 16l-3-3" />
    </>
  ),
}

export default function Icon({ name, size = 22 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}
