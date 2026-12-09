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
  // max affection (5 hearts): your Pokémon's best friend
  {
    id: 'best-friend',
    name: 'Best Friend Ribbon',
    colors: ['#f06595', '#ffdeeb', '#fff0f6'],
    sub: 'Max affection',
    story: 'Bzzt! The BEST FRIEND RIBBON! It loves you as much as a Pokémon can — five full hearts of affection. Every Pokémon that reaches max affection gets one, and keeps it. Zzt!',
  },
  // Training (the PC's Training tab, lib/training.js): all 510 EVs trained
  {
    id: 'training',
    name: 'Training Ribbon',
    colors: ['#f08c00', '#ffd43b', '#fff3bf'],
    sub: 'Max EVs',
    story: 'Bzzt! The TRAINING RIBBON! It trained at the gym until it couldn’t train any more — all 510 EVs. Every Pokémon that maxes its EVs gets one, and keeps it. Zzt!',
  },
  // …and every stat Hyper Trained with a Silver Bottle Cap: all six IVs 31
  {
    id: 'hyper-trained',
    name: 'Hyper Trained Ribbon',
    colors: ['#868e96', '#e9ecef', '#ffffff'],
    sub: 'All IVs 31',
    story: 'Bzzt! The HYPER TRAINED RIBBON! Six Silver Bottle Caps — every one of its stats Hyper Trained to IV 31, the best there is. Zzt!',
  },
]
/** The Training Ribbon (all 510 EVs) and the Hyper Trained Ribbon (every IV 31) — lib/partner.js gives them. */
export const TRAINING_RIBBON = 'training'
export const HYPER_RIBBON = 'hyper-trained'
/** The Best Friend Ribbon (lib/partner.js gives it at max affection). */
export const BEST_FRIEND = 'best-friend'

// Marks: a legendary or mythical Pokémon you caught carries its own one-of-a-kind mark (`for`: the
// trial's id in lib/trials.js, 'origin' for Arceus, 'roam-<id>' for a roaming legendary, 'shaymin',
// 'noble-<index>' for Hisui's Noble Pokémon in lib/nobles.js).
// colors: [background, ring, symbol]; `symbol`: what's drawn in the middle.
const mark = (key, id, name, symbol, colors, story, how) => ({ id: `mark-${id}`, kind: 'mark', for: key, name, symbol, colors, story, how })
export const MARKS = [
  mark('mewtwo', 'rocket', 'Team Rocket Mark', 'R', ['#1d1b20', '#e3350d', '#e3350d'], 'Born in Team Rocket’s lab — and freed from it.', 'Only the Mewtwo you calmed in the Rocket Hideout under Celadon City carries it.'),
  mark('origin', 'god', 'Mark of a God', '☸', ['#fff6c2', '#c9a227', '#c9a227'], 'The Original One, who shaped the universe.', 'Only the Arceus you calmed in the Hall of Origin, atop Mount Coronet, carries it.'),
  mark('hooh', 'rainbow', 'Rainbow Wing Mark', '🌈', ['#fff4e6', '#f76707', '#f76707'], 'Guardian of the skies, atop the Bell Tower.', 'Only the Ho-Oh you calmed atop Johto’s Bell Tower carries it.'),
  mark('lugia', 'tide', 'Guardian of the Seas Mark', '🌊', ['#e7f5ff', '#1c7ed6', '#1c7ed6'], 'It calmed the storms of the Whirl Islands.', 'Only the Lugia you calmed in Johto’s Whirl Islands carries it.'),
  mark('eternatus', 'darkest-day', 'Darkest Day Mark', '🌑', ['#2b0a3d', '#e64980', '#e64980'], 'It brought the Darkest Day to Galar.', 'Only the Eternatus you caught in Galar’s Max Raid Den carries it.'),
  mark('zacian', 'sword', 'Hero’s Sword Mark', '⚔️', ['#e7f5ff', '#1971c2', '#1971c2'], 'The hero of Galar who wields the sword.', 'Only the Zacian you caught in the Slumbering Weald carries it.'),
  mark('zamazenta', 'shield', 'Hero’s Shield Mark', '🛡️', ['#fff0f6', '#c2255c', '#c2255c'], 'The hero of Galar who bears the shield.', 'Only the Zamazenta you caught in the Slumbering Weald carries it.'),
  mark('giratina', 'renegade', 'Renegade Mark', '🌀', ['#1d1b20', '#c9a227', '#c92a2a'], 'Banished to the Distortion World for its violence.', 'Only the Giratina you calmed at Hisui’s Turnback Cave carries it.'),
  mark('dialga', 'time', 'Mark of Time', '⏳', ['#edf2ff', '#3b5bdb', '#3b5bdb'], 'Time began to move when it was born.', 'Only the Dialga you caught in Sinnoh’s Hall of Origin carries it.'),
  mark('palkia', 'space', 'Mark of Space', '🌌', ['#fff0f6', '#ae3ec9', '#ae3ec9'], 'It lives in a gap in the spatial dimension.', 'Only the Palkia you caught in Sinnoh’s Hall of Origin carries it.'),
  mark('yveltal', 'destruction', 'Mark of Destruction', '💀', ['#2a0a0e', '#e03131', '#e03131'], 'The Destruction Pokémon, who takes life itself.', 'Only the Yveltal you calmed at Kalos’s Geosenge Ruins carries it.'),
  mark('xerneas', 'life', 'Mark of Life', '🌳', ['#ebfbee', '#2f9e44', '#2f9e44'], 'The Life Pokémon, who healed Kalos.', 'Only the Xerneas you awakened in Team Flare’s Lab carries it.'),
  mark('zygarde', 'order', 'Order Mark', '⬢', ['#1d1b20', '#40c057', '#40c057'], 'The guardian of the ecosystem’s order.', 'Only the Zygarde 10% that joined you in Lumiose City carries it.'),
  mark('shaymin', 'gratitude', 'Gratitude Mark', '🌸', ['#fff0f6', '#51cf66', '#f783ac'], 'It came out of hiding to thank you.', 'Only the Shaymin that came out of hiding in Sinnoh’s Hall of Origin carries it.'),
  mark('noble-0', 'woods', 'Lord of the Woods Mark', '🪓', ['#fff4e6', '#a0522d', '#a0522d'], 'The frenzied Noble of the Obsidian Fieldlands, calmed at last.', 'Only the Kleavor you calmed in Hisui’s Obsidian Fieldlands carries it.'),
  mark('noble-1', 'ridge', 'Lady of the Ridge Mark', '💮', ['#fff0f6', '#2f9e44', '#e64980'], 'The graceful Noble of the Crimson Mirelands, calmed at last.', 'Only the Lilligant you calmed in Hisui’s Crimson Mirelands carries it.'),
  mark('noble-2', 'hollow', 'Lord of the Hollow Mark', '🔥', ['#fff4e6', '#d9480f', '#495057'], 'The blazing Noble of the Cobalt Coastlands, calmed at last.', 'Only the Arcanine you calmed in Hisui’s Cobalt Coastlands carries it.'),
  mark('noble-3', 'isles', 'Lord of the Isles Mark', '⚡', ['#f8f0e3', '#8c6a43', '#e03131'], 'The explosive Noble of the Coronet Highlands, calmed at last.', 'Only the Electrode you calmed in Hisui’s Coronet Highlands carries it.'),
  mark('noble-4', 'tundra', 'Lord of the Tundra Mark', '🧊', ['#e7f5ff', '#4dabf7', '#1971c2'], 'The towering Noble of the Alabaster Icelands, calmed at last.', 'Only the Avalugg you calmed in Hisui’s Alabaster Icelands carries it.'),
  // Experimentchu (the illegal experiment from Mystery Gift): a mark for every region, all its own
  ...[
    ['kanto', 'Subject 026 Mark', '🧪', 'Kanto: a secret lab’s Subject 026 — a Raichu no one was ever meant to see.'],
    ['johto', 'Overcharge Mark', '⚡', 'Johto: its cells were overcharged until its fur glowed gold.'],
    ['hoenn', 'Psychic Surge Mark', '🔮', 'Hoenn: the lab forced Alolan psychic power into it.'],
    ['sinnoh', 'Spacetime Rift Mark', '🕳️', 'Sinnoh: powered by a rift in space and time, hidden under the lab.'],
    ['unova', 'Gene Splice Mark', '🧬', 'Unova: its genes spliced with both Raichunites at once.'],
    ['kalos', 'Mega Core Mark', '💠', 'Kalos: a stolen Mega core that lets it Mega Evolve and Dynamax together.'],
    ['alola', 'Tail Surf Escape Mark', '🏄', 'Alola: it surfed away from the lab on its own tail and never looked back.'],
    ['galar', 'Max Voltage Mark', '🌩️', 'Galar: Dynamax energy pumped straight into its cheeks.'],
    ['paldea', 'Tera Fusion Mark', '💎', 'Paldea: Tera shards fused into its fur.'],
    ['hisui', 'Ancient Spark Mark', '✴️', 'Hisui: a spark from long ago, sealed in the lab’s vault — now part of it.'],
  ].map(([region, name, symbol, story]) =>
    mark(`experimentchu-${region}`, `experimentchu-${region}`, name, symbol, ['#1d1b20', '#ffd23f', '#ffd23f'], story, 'Only Experimentchu, the illegal experiment, carries it.'),
  ),
  mark('roam-144', 'frost', 'Frozen Wing Mark', '❄️', ['#e3fafc', '#15aabf', '#15aabf'], 'The legendary bird of ice.', 'Only the Articuno you caught roaming Kanto carries it.'),
  mark('roam-145', 'thunder', 'Thunder Wing Mark', '⚡', ['#fff9db', '#f59f00', '#f59f00'], 'The legendary bird of lightning.', 'Only the Zapdos you caught roaming Kanto carries it.'),
  mark('roam-146', 'flame', 'Flame Wing Mark', '🔥', ['#fff4e6', '#e8590c', '#e8590c'], 'The legendary bird of fire.', 'Only the Moltres you caught roaming Kanto carries it.'),
  mark('roam-243', 'thunderclap', 'Thunderclap Mark', '🌩️', ['#fff9db', '#e67700', '#e67700'], 'It fell with the lightning that struck the Brass Tower.', 'Only the Raikou you caught roaming Johto carries it.'),
  mark('roam-244', 'volcano', 'Volcano Mark', '🌋', ['#fff5f5', '#c92a2a', '#c92a2a'], 'It was born of the fire that burned the Brass Tower.', 'Only the Entei you caught roaming Johto carries it.'),
  mark('roam-245', 'aurora', 'Aurora Mark', '💧', ['#e7f5ff', '#1098ad', '#7048e8'], 'It came with the rain that put out the Brass Tower’s fire.', 'Only the Suicune you caught roaming Johto carries it.'),
]
/** The mark a legendary caught from `key` (a trial's id, 'origin', 'roam-<id>', 'shaymin') carries — or null. */
export const markFor = (key) => MARKS.find((m) => m.for === (typeof key === 'number' ? `noble-${key}` : key)) ?? null

export const ribbonById = (id) => RIBBONS.find((r) => r.id === id) ?? MARKS.find((m) => m.id === id) ?? null
export const championRibbon = (region) => RIBBONS.find((r) => r.region === region) ?? null
/** A Pokémon's ribbons and marks (the ones that exist), in the order above. */
export const ribbonsOf = (p) => [...RIBBONS, ...MARKS].filter((r) => p?.ribbons?.includes(r.id))

/** What Rotom says about a ribbon or mark (its pop-up, when you tap one). */
export function ribbonStory(r) {
  if (!r) return ''
  if (r.kind === 'mark')
    return `Bzzt! The ${r.name.toUpperCase()}! ${r.story} ${r.how} ${r.for.startsWith('experimentchu-') ? 'Experimentchu has one for every region' : r.for.startsWith('noble-') ? 'A Noble’s mark is one of a kind' : 'A legendary’s mark is one of a kind'} — no other Pokémon can ever earn it. Zzt!`
  if (r.story) return r.story
  return `Bzzt! The ${r.name.toUpperCase()}! Beat ${r.name.replace(' Champion Ribbon', '')}’s Elite Four and Champion, and every Pokémon on your team gets it as they enter the Hall of Fame. Proof they helped you become the Champion! Zzt!`
}
