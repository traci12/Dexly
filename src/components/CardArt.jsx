import { artworkUrl, spriteUrl } from '../lib/pokeapi.js'

// Official artwork (same quality as the detail page); small sprite only if that's missing.
export default function CardArt({ id, size = 96 }) {
  return (
    <img
      src={artworkUrl(id)}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      onError={(event) => {
        const img = event.currentTarget
        if (img.dataset.fallback) img.classList.add('is-missing')
        else {
          img.dataset.fallback = '1'
          img.src = spriteUrl(id)
        }
      }}
    />
  )
}
