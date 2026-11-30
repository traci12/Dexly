import { artworkUrl, spriteUrl } from '../lib/pokeapi.js'

// Official artwork (same quality as the detail page). `candidates` lets a form try its own
// artwork first; the small sprite is only a last resort.
export default function CardArt({ id, candidates = null, size = 96 }) {
  const sources = [...(candidates ?? []), artworkUrl(id), spriteUrl(id)].filter(
    (src, i, list) => src && list.indexOf(src) === i,
  )
  return (
    <img
      src={sources[0]}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      onError={(event) => {
        const img = event.currentTarget
        const next = Number(img.dataset.attempt ?? 0) + 1
        if (next < sources.length) {
          img.dataset.attempt = String(next)
          img.src = sources[next]
        } else img.classList.add('is-missing')
      }}
    />
  )
}
