// Badge colours for each Pokémon type. `dark: true` means use dark text on that colour.
export const TYPE_COLORS = {
  normal: { bg: '#9fa19f' },
  fire: { bg: '#e8572a' },
  water: { bg: '#2f80ed' },
  electric: { bg: '#f5c518', dark: true },
  grass: { bg: '#3fa34d' },
  ice: { bg: '#5ccde8', dark: true },
  fighting: { bg: '#d9731a' },
  poison: { bg: '#9149c7' },
  ground: { bg: '#a8702a' },
  flying: { bg: '#7fa6e8' },
  psychic: { bg: '#e94f84' },
  bug: { bg: '#8ea31b' },
  rock: { bg: '#ad9e69' },
  ghost: { bg: '#6b4f8a' },
  dragon: { bg: '#5466d9' },
  dark: { bg: '#5a4b4c' },
  steel: { bg: '#5e9db5' },
  fairy: { bg: '#e57fd8' },
  // Terastallization's Stellar type: a rainbow
  stellar: { bg: 'linear-gradient(135deg, #ff5d8f, #ffb13b, #5be37a, #4cc3ff, #8a6bff)' },
}

export function typeStyle(type) {
  const color = TYPE_COLORS[type] ?? { bg: '#9fa19f' }
  return { background: color.bg, color: color.dark ? '#1d1b20' : '#ffffff' }
}
