// The Tera Jewel crowns, one per Tera Type (src/assets/tera/<type>.webp); Stellar's is the Tera
// crystal.
const files = import.meta.glob('../assets/tera/*.webp', { eager: true, import: 'default' })

export const TERA_CROWNS = Object.fromEntries(Object.entries(files).map(([path, url]) => [path.match(/([a-z]+)\.webp$/)[1], url]))
