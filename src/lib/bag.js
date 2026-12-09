import { BALL_ITEMS } from './balls.js'
import { EVENT_Z_CRYSTALS, HELD_ITEMS, HELD_SLOTS, heldIds, heldLimit, MEGA_ITEMS, SIGNATURE_Z_CRYSTALS, slotReady, slotsOpen, Z_CRYSTALS } from './held.js'
import { CURES } from './conditions.js'
import { TERA_SHARDS } from './tera.js'
import { PLATE_ITEMS } from './origin.js'
import seedOfMastery from '../assets/items/seed-of-mastery.webp'
import zygardeCell from '../assets/items/zygarde-cell.svg'
import { dayOf, getPartner, setPartnerHeld, setPartnerSlots } from './partner.js'
import { readPref, writePref } from './prefs.js'

// Your Bag and Poké Dollars (₽): money from winning battles, items from the Poké Mart (everyday
// items, plus evolution stones/items and the Link Cable, which only the Mart sells),
// and gifts — Rotom (and each Rotom form) on the start screen once a day, and things your
// partner finds now and then. Only common items: no Master Balls, Rare Candies or the like.

const ITEM_SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items'
// the Training Ticket (no such item in the games): a red-and-yellow ticket with a dumbbell
const TICKET_ICON = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M3 9h26v4a3 3 0 0 0 0 6v4H3v-4a3 3 0 0 0 0-6z" fill="#ffd23f" stroke="#3b0a10" stroke-width="1.8" stroke-linejoin="round"/><path d="M22 9v14" stroke="#e3350d" stroke-width="1.6" stroke-dasharray="2 1.6"/><rect x="7" y="14.2" width="11" height="3.6" rx="1" fill="#3b0a10"/><rect x="6" y="12" width="3" height="8" rx="1" fill="#e3350d" stroke="#3b0a10" stroke-width="1.2"/><rect x="16" y="12" width="3" height="8" rx="1" fill="#e3350d" stroke="#3b0a10" stroke-width="1.2"/><circle cx="25.5" cy="16" r="1.6" fill="#e3350d"/></svg>',
)}`

export const ITEMS = {
  'poke-ball': { name: 'Poké Ball', price: 200, kind: 'ball', bonus: 1, about: 'A ball for catching wild Pokémon.' },
  'great-ball': { name: 'Great Ball', price: 600, kind: 'ball', bonus: 1.5, about: 'Catches Pokémon better than a Poké Ball.' },
  'ultra-ball': { name: 'Ultra Ball', price: 800, kind: 'ball', bonus: 2, about: 'Catches Pokémon better than a Great Ball.' },
  // event only (Mystery Gift; never sold): always catches
  'master-ball': {
    name: 'Master Ball',
    price: 0,
    kind: 'ball',
    bonus: 255,
    master: true,
    event: true,
    about: 'The best ball there is: it catches any wild Pokémon without fail. Take it from the PC Box to use it.',
  },
  potion: { name: 'Potion', price: 200, kind: 'heal', heal: 20, about: 'Restores 20 HP in battle.' },
  'super-potion': { name: 'Super Potion', price: 700, kind: 'heal', heal: 60, about: 'Restores 60 HP in battle.' },
  'hyper-potion': { name: 'Hyper Potion', price: 1500, kind: 'heal', heal: 120, about: 'Restores 120 HP in battle.' },
  'fresh-water': { name: 'Fresh Water', price: 200, kind: 'heal', heal: 30, about: 'Water with lots of minerals. Restores 30 HP in battle.' },
  'soda-pop': { name: 'Soda Pop', price: 300, kind: 'heal', heal: 50, about: 'A fizzy soda drink. Restores 50 HP in battle.' },
  lemonade: { name: 'Lemonade', price: 400, kind: 'heal', heal: 70, about: 'A very sweet and refreshing drink. Restores 70 HP in battle.' },
  'moomoo-milk': { name: 'Moomoo Milk', price: 600, kind: 'heal', heal: 100, about: 'Milk with a very high nutrition content. Restores 100 HP in battle.' },
  'max-potion': { name: 'Max Potion', price: 2500, kind: 'heal', heal: Infinity, about: 'Fully restores HP in battle.' },
  'full-restore': {
    name: 'Full Restore',
    price: 3000,
    kind: 'heal',
    heal: Infinity,
    cures: CURES['full-heal'],
    about: 'Fully restores HP and cures any status condition, and confusion, in battle.',
  },
  // status medicine: cures a status condition in battle (lib/conditions.js)
  antidote: { name: 'Antidote', price: 100, kind: 'cure', cures: CURES.antidote, about: 'Cures poison in battle.' },
  'paralyze-heal': { name: 'Paralyze Heal', price: 200, kind: 'cure', cures: CURES['paralyze-heal'], about: 'Cures paralysis in battle.' },
  awakening: { name: 'Awakening', price: 100, kind: 'cure', cures: CURES.awakening, about: 'Wakes a sleeping Pokémon in battle.' },
  'burn-heal': { name: 'Burn Heal', price: 200, kind: 'cure', cures: CURES['burn-heal'], about: 'Heals a burn in battle.' },
  'ice-heal': { name: 'Ice Heal', price: 100, kind: 'cure', cures: CURES['ice-heal'], about: 'Thaws a frozen Pokémon in battle.' },
  'full-heal': { name: 'Full Heal', price: 400, kind: 'cure', cures: CURES['full-heal'], about: 'Cures any status condition, and confusion, in battle.' },
  revive: {
    name: 'Revive',
    price: 2000,
    kind: 'revive',
    revive: 0.5,
    about: 'In battle: revives a fainted Pokémon on your team with half its HP. Out of battle: wakes your partner right up — no waiting for Chansey.',
  },
  'max-revive': {
    name: 'Max Revive',
    price: 4000,
    kind: 'revive',
    revive: 1,
    about: 'In battle: revives a fainted Pokémon on your team with all its HP. Out of battle: wakes your partner right up — no waiting for Chansey.',
  },
  // Evolution stones and items, and the Link Cable: Poké Mart only (never gifts or finds)
  'fire-stone': { name: 'Fire Stone', price: 3000, kind: 'stone', about: 'Evolves Vulpix, Growlithe, Eevee and others.' },
  'water-stone': { name: 'Water Stone', price: 3000, kind: 'stone', about: 'Evolves Poliwhirl, Shellder, Staryu, Eevee and others.' },
  'thunder-stone': { name: 'Thunder Stone', price: 3000, kind: 'stone', about: 'Evolves Pikachu, Eevee, Magneton, Eelektrik and others.' },
  'leaf-stone': { name: 'Leaf Stone', price: 3000, kind: 'stone', about: 'Evolves Gloom, Weepinbell, Exeggcute, Eevee and others.' },
  'ice-stone': { name: 'Ice Stone', price: 3000, kind: 'stone', about: 'Evolves Eevee, Crabrawler, Cetoddle and others.' },
  'moon-stone': { name: 'Moon Stone', price: 3000, kind: 'stone', about: 'Evolves Clefairy, Jigglypuff, Nidorina, Nidorino and others.' },
  'sun-stone': { name: 'Sun Stone', price: 3000, kind: 'stone', about: 'Evolves Gloom, Sunkern, Cottonee, Petilil and Helioptile.' },
  'shiny-stone': { name: 'Shiny Stone', price: 3000, kind: 'stone', about: 'Evolves Togetic, Roselia, Minccino and Floette.' },
  'dusk-stone': { name: 'Dusk Stone', price: 3000, kind: 'stone', about: 'Evolves Murkrow, Misdreavus, Lampent and Doublade.' },
  'dawn-stone': { name: 'Dawn Stone', price: 3000, kind: 'stone', about: 'Evolves Kirlia into Gallade and Snorunt into Froslass.' },
  'sweet-apple': { name: 'Sweet Apple', price: 3000, kind: 'evo', about: 'Evolves Applin into Appletun.' },
  'tart-apple': { name: 'Tart Apple', price: 3000, kind: 'evo', about: 'Evolves Applin into Flapple.' },
  'syrupy-apple': { name: 'Syrupy Apple', price: 3000, kind: 'evo', about: 'Evolves Applin into Dipplin.' },
  'cracked-pot': { name: 'Cracked Pot', price: 3000, kind: 'evo', about: 'Evolves Sinistea into Polteageist.' },
  'unremarkable-teacup': { name: 'Unremarkable Teacup', price: 3000, kind: 'evo', about: 'Evolves Poltchageist into Sinistcha.' },
  'metal-alloy': { name: 'Metal Alloy', price: 3000, kind: 'evo', about: 'Evolves Duraludon into Archaludon.' },
  'black-augurite': { name: 'Black Augurite', price: 3000, kind: 'evo', about: 'Evolves Scyther into Kleavor.' },
  'peat-block': { name: 'Peat Block', price: 3000, kind: 'evo', about: 'Evolves Ursaring into Ursaluna.' },
  'auspicious-armor': { name: 'Auspicious Armor', price: 3000, kind: 'evo', about: 'Evolves Charcadet into Armarouge.' },
  'malicious-armor': { name: 'Malicious Armor', price: 3000, kind: 'evo', about: 'Evolves Charcadet into Ceruledge.' },
  'link-cable': {
    name: 'Link Cable',
    price: 3000,
    kind: 'cable',
    sprite: 'linking-cord',
    about: 'Triggers a trade evolution: Kadabra, Machoke, Graveler, Haunter, Onix, Scyther…',
  },
  // event items: Mystery Gift only (never sold)
  'scroll-of-darkness': {
    name: 'Scroll of Darkness',
    price: 0,
    kind: 'evo',
    event: true,
    about: 'Event item (Mystery Gift only). Evolves Kubfu into Single Strike Urshifu (Fighting/Dark).',
  },
  'scroll-of-waters': {
    name: 'Scroll of Waters',
    price: 0,
    kind: 'evo',
    event: true,
    about: 'Event item (Mystery Gift only). Evolves Kubfu into Rapid Strike Urshifu (Fighting/Water).',
  },
  'seed-of-mastery': {
    name: 'Seed of Mastery',
    price: 0,
    kind: 'held',
    event: true,
    effect: 'seed-of-mastery',
    icon: seedOfMastery, // its own picture (PokéAPI has none)
    about:
      'Event item (Mystery Gift only). Held by a Hisuian Pokémon: it can use Strong Style (hits harder) and Agile Style (hits softer, but moves twice that turn) in battle.',
  },
  'max-soup': {
    name: 'Max Soup',
    price: 0,
    kind: 'held',
    event: true,
    effect: 'max-soup',
    sprite: 'max-mushrooms',
    about:
      'Event item (Mystery Gift only). Held: a Pokémon with a Gigantamax form can Gigantamax once per battle (the Gigantamax button), for 3 moves.',
  },
  // form-changing held items — Rotom's gifts from Sinnoh's Hall of Origin (lib/trials.js): in battle,
  // the Pokémon holding its own changes form as the battle starts (FORM_ITEMS in screens/PC/Adventure.jsx)
  'adamant-crystal': {
    name: 'Adamant Crystal',
    price: 0,
    kind: 'held',
    event: true,
    effect: 'form',
    about: 'Held by Dialga: it changes into its Origin Forme as a battle starts.',
  },
  'lustrous-globe': {
    name: 'Lustrous Globe',
    price: 0,
    kind: 'held',
    event: true,
    effect: 'form',
    about: 'Held by Palkia: it changes into its Origin Forme as a battle starts.',
  },
  gracidea: {
    name: 'Gracidea',
    price: 0,
    kind: 'held',
    event: true,
    effect: 'form',
    about: 'Held by Shaymin: it changes into its Sky Forme (Grass/Flying) as a battle starts.',
  },
  'griseous-core': {
    name: 'Griseous Core',
    price: 0,
    kind: 'held',
    event: true,
    effect: 'form',
    about: 'Held by Giratina: it changes into its Origin Forme as a battle starts.',
  },
  'rusted-sword': {
    name: 'Rusted Sword',
    price: 0,
    kind: 'held',
    event: true,
    effect: 'form',
    about: 'Held by Zacian: it changes into its Crowned Sword form (Fairy/Steel) as a battle starts.',
  },
  'rusted-shield': {
    name: 'Rusted Shield',
    price: 0,
    kind: 'held',
    event: true,
    effect: 'form',
    about: 'Held by Zamazenta: it changes into its Crowned Shield form (Fighting/Steel) as a battle starts.',
  },
  'zygarde-cell': {
    name: 'Zygarde Cell',
    price: 0,
    kind: 'cell',
    event: true,
    icon: zygardeCell,
    about: 'Found by your partner in Kalos. Use them at the Reassembly Unit in Alola to change your Zygarde: 50 for its 50% Forme, 100 for Power Construct.',
  },
  // complete the Pokédex (all 1,025 caught): Rotom gives you the Shiny Charm — shiny Pokémon three
  // times as often in the Adventure (SHINY_CHARM_BOOST in screens/PC/Adventure.jsx)
  'shiny-charm': {
    name: 'Shiny Charm',
    price: 0,
    kind: 'key',
    event: true,
    notSold: true,
    about: 'A shiny charm that makes shiny Pokémon appear three times as often. Rotom’s reward for completing the Pokédex.',
  },
  // Training (the PC's Training tab, lib/training.js): Training Tickets come from Gym rematches
  // (once you're the region's Champion), Silver Bottle Caps from winning its League again
  'training-ticket': {
    name: 'Training Ticket',
    price: 0,
    kind: 'training',
    notSold: true,
    icon: TICKET_ICON,
    about: 'One training session for your partner at the PC’s Training gym — it raises its EVs in a stat. Won in Gym rematches once you’re a region’s Champion.',
  },
  'bottle-cap': {
    name: 'Silver Bottle Cap',
    price: 0,
    kind: 'training',
    notSold: true,
    about: 'Hyper Training: makes one of your partner’s stats’ IVs the best there is (31). Lv. 50 and up. Use it on the PC’s Training tab. Won by beating a League again as its Champion.',
  },
  'ability-capsule': {
    name: 'Ability Capsule',
    price: 10000,
    kind: 'ability',
    about: 'Switches a Pokémon’s ability to its other regular ability (for Pokémon with two). Use it in the PC Box.',
  },
  'ability-patch': {
    name: 'Ability Patch',
    price: 30000,
    kind: 'ability',
    about: 'Switches a Pokémon’s ability to its hidden ability — or back to its regular one. Use it in the PC Box.',
  },
}
// held items, Z-Crystals and Mega Stones (lib/held.js): Poké Mart only too
// (and Arceus's 17 Plates: Rotom's reward for catching it in the Hall of Origin — lib/origin.js)
Object.assign(ITEMS, HELD_ITEMS, Z_CRYSTALS, SIGNATURE_Z_CRYSTALS, EVENT_Z_CRYSTALS, MEGA_ITEMS, TERA_SHARDS, PLATE_ITEMS)
// every other Poké Ball (lib/balls.js): sold at the Mart — Hisui's only work in Hisui
Object.assign(ITEMS, BALL_ITEMS)
export const EVOLUTION_KINDS = new Set(['stone', 'evo', 'cable'])
export const HOLDABLE_KINDS = new Set(['held', 'zcrystal', 'mega', 'tera', 'plate'])
// Every item, in Bag order; the Poké Mart sells all but event items (those come only from Mystery
// Gift) and Legendary / Mythical Pokémon's Mega Stones
export const ALL_ITEMS = Object.keys(ITEMS)
export const MART = ALL_ITEMS.filter((id) => !ITEMS[id].event && !ITEMS[id].notSold)

// (an item with its own picture in Dexly's assets has `icon`)
export const itemSprite = (id) => ITEMS[id]?.icon ?? `${ITEM_SPRITES}/${ITEMS[id]?.sprite ?? id}.png`
export const TERA_ORB = `${ITEM_SPRITES}/tera-orb.png`
export const formatMoney = (n) => `₽${Math.max(0, Math.round(n)).toLocaleString('en-US')}`

const EMPTY = { money: 0, items: {}, gifts: {}, finds: { day: null, count: 0, last: 0 }, last: null }
let state = { ...EMPTY, ...readPref('bag', {}) }
const listeners = new Set()

function save(next) {
  state = next
  writePref('bag', next)
  listeners.forEach((listener) => listener(next))
}

export const getBag = () => state
export function subscribeBag(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const countOf = (id) => state.items[id] ?? 0

/**
 * Add money and/or items. `gift` = { money, items: { id: count } }; `from` names who it came
 * from and `kind` how ('gift' from Rotom, 'find' by your partner, 'prize' for a battle) — both
 * for the "You got…" toast.
 */
export function receive(gift, from = null, kind = 'gift') {
  const items = { ...state.items }
  for (const [id, n] of Object.entries(gift.items ?? {})) items[id] = (items[id] ?? 0) + n
  save({
    ...state,
    money: state.money + (gift.money ?? 0),
    items,
    last: { ...gift, from, kind, at: Date.now() }, // the newest one, for the toast
  })
}

/** Use up `n` of an item at once. Returns false (and uses none) if you don't have that many. */
export function spendItems(id, n) {
  if (countOf(id) < n) return false
  save({ ...state, items: { ...state.items, [id]: countOf(id) - n } })
  return true
}

/** Use up one of an item. Returns false if you have none. */
export function spendItem(id) {
  if (!countOf(id)) return false
  save({ ...state, items: { ...state.items, [id]: countOf(id) - 1 } })
  return true
}

const stash = (id) => save({ ...state, items: { ...state.items, [id]: countOf(id) + 1 } })

/** Give your partner an item from the Bag to hold, alongside what it holds (up to 6 different items). */
export function giveHeld(id) {
  const partner = getPartner()
  const held = heldIds(partner)
  if (!partner || !HOLDABLE_KINDS.has(ITEMS[id]?.kind) || held.includes(id) || held.length >= heldLimit(partner)) return false
  // (one Plate at a time)
  if (ITEMS[id].kind === 'plate' && held.some((h) => ITEMS[h]?.kind === 'plate')) return false
  if (!spendItem(id)) return false
  setPartnerHeld([...held, id])
  return true
}

/** Take one of your partner's held items back into the Bag. */
export function takeHeld(id) {
  const held = heldIds(getPartner())
  if (!held.includes(id)) return
  stash(id)
  setPartnerHeld(held.filter((h) => h !== id))
}

/** Unlock your partner's next held item slot, if its requirement is met (paying for the ₽ one). */
export function unlockHeldSlot() {
  const partner = getPartner()
  const index = slotsOpen(partner)
  const slot = HELD_SLOTS[index]
  if (!slot || !slotReady(partner, index, state.money)) return false
  if (slot.need === 'money') save({ ...state, money: state.money - slot.cost })
  setPartnerSlots(index + 1)
  return true
}

/** Its held items used up in a battle (a berry, a Focus Sash) are gone. */
export function consumeHeld(ids) {
  const held = heldIds(getPartner())
  if (ids.length) setPartnerHeld(held.filter((h) => !ids.includes(h)))
}

/** Buy `count` of an item at the Poké Mart. Returns false if you can't afford it. */
export function buy(id, count = 1) {
  const cost = ITEMS[id].price * count
  if (state.money < cost) return false
  save({ ...state, money: state.money - cost, items: { ...state.items, [id]: countOf(id) + count } })
  return true
}

/** Money for winning a battle (none for losing or running). */
export function battlePrize(wild) {
  const bonus = wild.rarity === 'legendary' ? 3 : wild.rarity === 'pseudo' ? 2 : 1
  return Math.round((30 + wild.level * 15) * bonus)
}

// ---------- Gifts ----------

const pick = (table, random) => {
  const total = table.reduce((sum, [weight]) => sum + weight, 0)
  let roll = random() * total
  for (const [weight, make] of table) {
    roll -= weight
    if (roll <= 0) return make(random)
  }
  return table[0][1](random)
}
const between = (random, min, max) => min + Math.floor(random() * (max - min + 1))
const roundTo = (n, step) => Math.round(n / step) * step

// What Rotom (and its forms) hand out once a day
const ROTOM_GIFTS = [
  [30, (r) => ({ money: roundTo(between(r, 150, 600), 50) })],
  [24, (r) => ({ items: { 'poke-ball': between(r, 2, 5) } })],
  [9, (r) => ({ items: { 'great-ball': between(r, 1, 2) } })],
  [4, () => ({ items: { 'ultra-ball': 1 } })],
  [18, (r) => ({ items: { potion: between(r, 1, 3) } })],
  [8, () => ({ items: { 'super-potion': 1 } })],
  [2, () => ({ items: { 'hyper-potion': 1 } })],
  [5, () => ({ items: { revive: 1 } })],
]

// What your partner digs up now and then (smaller)
const PARTNER_FINDS = [
  [34, (r) => ({ money: roundTo(between(r, 20, 200), 10) })],
  [26, () => ({ items: { 'poke-ball': 1 } })],
  [6, () => ({ items: { 'great-ball': 1 } })],
  [24, () => ({ items: { potion: 1 } })],
  [6, () => ({ items: { 'super-potion': 1 } })],
  [2, () => ({ items: { revive: 1 } })],
]

// Who's That Pokémon? prizes: now and then for a right answer, and a bigger one every 5 in a row
const QUIZ_PRIZES = [
  [36, (r) => ({ money: roundTo(between(r, 100, 400), 50) })],
  [20, (r) => ({ items: { 'poke-ball': between(r, 1, 3) } })],
  [8, () => ({ items: { 'great-ball': 1 } })],
  [3, () => ({ items: { 'ultra-ball': 1 } })],
  [20, (r) => ({ items: { potion: between(r, 1, 2) } })],
  [8, () => ({ items: { 'super-potion': 1 } })],
  [2, () => ({ items: { 'hyper-potion': 1 } })],
  [3, () => ({ items: { revive: 1 } })],
]
export const QUIZ_PRIZE_CHANCE = 0.3

/**
 * Maybe a prize for a right answer in Who's That Pokémon? (`streak` = right answers in a row,
 * counting this one): 30% of the time, and always on every 5th in a row — with ₽500–1,000 extra.
 * Returns the gift (already in your Bag) or null.
 */
export function quizPrize(streak, random = Math.random) {
  const milestone = streak > 0 && streak % 5 === 0
  if (!milestone && random() >= QUIZ_PRIZE_CHANCE) return null
  const gift = pick(QUIZ_PRIZES, random)
  if (milestone) gift.money = (gift.money ?? 0) + roundTo(between(random, 500, 1000), 50)
  receive(gift, 'Rotom', 'quiz')
  return gift
}

/** Describe a gift: "3 Poké Balls", "₽250", "a Potion". */
export function describeGift(gift) {
  const parts = []
  if (gift.money) parts.push(formatMoney(gift.money))
  for (const [id, n] of Object.entries(gift.items ?? {})) {
    const name = ITEMS[id]?.name ?? id
    parts.push(n === 1 ? `${/^[AEIOU]/.test(name) ? 'an' : 'a'} ${name}` : `${n} ${name.replace(/Ball$/, 'Balls').replace(/Potion$/, 'Potions').replace(/Revive$/, 'Revives')}`)
  }
  return parts.join(' and ')
}

/**
 * Rotom's daily gift on the start screen. `who` is 'rotom' or a form ('heat', 'wash', …):
 * each gives once a day. Returns the gift, or null if that one already gave today.
 */
export function dailyRotomGift(who, label, now = new Date(), random = Math.random) {
  const today = dayOf(now)
  if (state.gifts[who] === today) return null
  const gift = pick(ROTOM_GIFTS, random)
  state = { ...state, gifts: { ...state.gifts, [who]: today } }
  receive(gift, label)
  return gift
}

export const MAX_FINDS_A_DAY = 5
const FIND_GAP = 40 * 60 * 1000 // at least 40 minutes between finds

/**
 * Maybe your partner found something (call now and then). `chance` is the odds when a find is
 * allowed (up to 5 a day, 40 minutes apart). Returns the find, or null.
 */
export function maybePartnerFind(name, chance = 0.25, now = new Date(), random = Math.random) {
  const today = dayOf(now)
  const finds = state.finds?.day === today ? state.finds : { day: today, count: 0, last: state.finds?.last ?? 0 }
  if (finds.count >= MAX_FINDS_A_DAY || now.getTime() - finds.last < FIND_GAP || random() >= chance) return null
  const gift = pick(PARTNER_FINDS, random)
  state = { ...state, finds: { day: today, count: finds.count + 1, last: now.getTime() } }
  receive(gift, name, 'find')
  return gift
}
