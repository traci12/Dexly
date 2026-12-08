// Gym Leaders', the Elite Four's and Champions' own pictures (src/assets/leaders/<region>/<name>.png),
// where there is one — otherwise they use a Trainer class sprite. So far: Kanto's 8 Gym Leaders.
const files = import.meta.glob('../assets/leaders/*/*.png', { eager: true, import: 'default' })
const ART = Object.fromEntries(Object.entries(files).map(([path, url]) => [path.match(/leaders\/([a-z]+\/[a-z-]+)\.png$/)[1], url]))

// 'Lt. Surge' → 'surge', 'Crasher Wake' → 'crasher-wake', 'Tate & Liza' → 'tate-liza'
const slug = (name) =>
  name
    .toLowerCase()
    .replace(/^lt\.\s*/, '')
    .replace(/[^a-z]+/g, '-')
    .replace(/^-|-$/g, '')

/** The picture of `name` (a leader in `region`), or null. The same person in another region counts. */
export function leaderArt(region, name) {
  const key = slug(name)
  return ART[`${region}/${key}`] ?? Object.entries(ART).find(([k]) => k.endsWith(`/${key}`))?.[1] ?? null
}
