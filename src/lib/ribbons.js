// Ribbons your Pokémon can earn. A region's Champion Ribbon goes to every Pokémon on your team
// when you beat that region's Elite Four and Champion (it enters the Hall of Fame).
// Each Pokémon keeps its ribbons (`ribbons`: ids) — see awardRibbon in lib/partner.js.

const champion = (region, name, colors) => ({
  id: `champion-${region}`,
  region,
  name: `${name} Champion Ribbon`,
  colors,
})

// colors: [ribbon, rosette, center]
export const RIBBONS = [
  champion('kanto', 'Kanto', ['#e3350d', '#ffd43b', '#fff6c2']),
  champion('johto', 'Johto', ['#c9a227', '#f4e7b0', '#ffffff']),
  champion('hoenn', 'Hoenn', ['#2e9e5b', '#7fd0ff', '#eafaff']),
  champion('sinnoh', 'Sinnoh', ['#3b5bdb', '#d0d8ff', '#ffffff']),
  champion('unova', 'Unova', ['#2b2b2b', '#f1f1f1', '#ffd43b']),
  champion('kalos', 'Kalos', ['#1971c2', '#ff8fc7', '#ffffff']),
  champion('alola', 'Alola', ['#f76707', '#ffe066', '#fff9db']),
  champion('galar', 'Galar', ['#7048e8', '#ff6b9a', '#fff0f6']),
  champion('paldea', 'Paldea', ['#c92a2a', '#b197fc', '#f3f0ff']),
]

export const ribbonById = (id) => RIBBONS.find((r) => r.id === id) ?? null
export const championRibbon = (region) => RIBBONS.find((r) => r.region === region) ?? null
/** A Pokémon's ribbons (the ones that exist), in the order above. */
export const ribbonsOf = (p) => RIBBONS.filter((r) => p?.ribbons?.includes(r.id))
