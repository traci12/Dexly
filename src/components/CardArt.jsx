import { artworkUrl, imageVariants, spriteUrl } from '../lib/pokeapi.js'

// Official artwork (same quality as the detail page). `candidates` lets a form try its own
// artwork first; the small sprite is only a last resort.
export default function CardArt({ id, candidates = null, size = 96, shiny = false }) {
  const base = [...(candidates ?? []), artworkUrl(id), spriteUrl(id)].filter(
    (src, i, list) => src && list.indexOf(src) === i,
  )
  // Shiny: try the shiny artwork first, falling back to the normal one.
  const sources = shiny ? imageVariants(base, null, { shiny: true }).art : base
  return (
    <img
      key={sources[0]}
      src={sources[0]}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      // CORS request so the service worker can cache it (and not as a padded "opaque" response)
      crossOrigin="anonymous"
      // Shimmers until loaded, then fades in (see .card-art in index.css).
      className="card-art"
      onLoad={(event) => event.currentTarget.classList.add('is-loaded')}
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
