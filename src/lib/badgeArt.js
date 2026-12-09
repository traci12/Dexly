// Each region's Gym Badge pictures (assets/badges/<region>-<index>.png; Alola: its Island crystals)
const ART = Object.fromEntries(
  Object.entries(import.meta.glob('../assets/badges/*.png', { eager: true, import: 'default' })).map(([path, url]) => [
    path.split('/').pop().replace('.png', ''),
    url,
  ]),
)
/** A region's badge art for its Gym `index` (0–7), or null. */
export const badgeArt = (region, index) => (region ? (ART[`${region}-${index}`] ?? null) : null)
