// Rotom's comments about a Pokémon, built from its real Pokédex data (name, category, types,
// height, weight, Pokédex entry). Electric chatter included.

const pick = (list) => list[Math.floor(Math.random() * list.length)]
const cap = (word) => word.charAt(0).toUpperCase() + word.slice(1)

const INTROS = [
  'Bzzt! I recommend {name}!',
  'Zzt-zzt! How about {name}?',
  'Rotom’s pick: {name}! Bzzt!',
  'Kzzt! You should meet {name}!',
  'Bzzrt! My circuits say… {name}!',
]

const OUTROS = ['Want to see it? Zzt!', 'Check it out! Bzzt!', 'Good pick, right? Zzt-zzt!', 'I’d catch it! Bzzt!']

function sizeComment(heightM) {
  if (!heightM) return null
  if (heightM < 0.4) return `Only ${heightM} m tall… it’d fit in your backpack! Zzt!`
  if (heightM < 1) return `It’s ${heightM} m tall, about knee-high to a Trainer!`
  if (heightM < 1.9) return `At ${heightM} m, it’s about as tall as you!`
  if (heightM < 4) return `It’s ${heightM} m tall, taller than a basketball hoop! Bzzt!`
  return `It’s ${heightM} m tall! Bigger than a bus! KZZZT!`
}

function weightComment(weightKg) {
  if (!weightKg) return null
  if (weightKg < 1) return `It weighs just ${weightKg} kg, lighter than a bag of sugar!`
  if (weightKg > 300) return `It weighs ${weightKg} kg… heavier than a piano! Bzzt!`
  return null
}

// First sentence of the Pokédex entry, if it's short enough for the dialogue box.
function entryQuote(flavor) {
  if (!flavor) return null
  const sentence = flavor.match(/^.*?[.!?](\s|$)/)?.[0]?.trim() ?? flavor
  return sentence.length <= 110 ? `My data says: “${sentence}”` : null
}

/** A recommendation line for this Pokémon (`data` from loadPokemon). */
export function rotomComment(data) {
  const form = data.forms?.[0] ?? {}
  const types = (form.types ?? []).map(cap)
  const parts = [pick(INTROS).replace('{name}', data.name)]

  const kind = data.genus ? `the ${data.genus}` : 'a Pokémon'
  if (types.length) parts.push(`It’s ${kind}, ${types.join('/')} type.`)
  else parts.push(`It’s ${kind}.`)

  // One fun fact: its size, its weight or a line from its Pokédex entry.
  const facts = [sizeComment(form.heightM), weightComment(form.weightKg), entryQuote(data.flavor)].filter(Boolean)
  if (facts.length) parts.push(pick(facts))
  parts.push(pick(OUTROS))
  return parts.join(' ')
}

export const SCANNING = 'Bzzt… scanning the Pokédex… zzt…'
