import { useSyncExternalStore } from 'react'

import { ITEMS, spendItem } from './bag.js'
import { buzzPhone } from './buzz.js'
import { playPokemonCry } from './cry.js'
import { itemEvolution, tradeEvolution, withForm } from './evolution.js'
import { evolveOwned, partnerName } from './partner.js'
import { sfxEvolveCharge, sfxEvolveDone } from './sfx.js'
import { bumpStat } from './trainerStats.js'

// The evolution playing now. Kept outside the components: evolving your partner changes it,
// and the PC Box redraws for the new Pokémon while the scene plays on.
let scene = null // { fromId, toId, from, to, item, done }
const sceneListeners = new Set()
export function setScene(next) {
  scene = typeof next === 'function' ? next(scene) : next
  sceneListeners.forEach((listener) => listener())
}
export const useScene = () =>
  useSyncExternalStore(
    (listener) => {
      sceneListeners.add(listener)
      return () => sceneListeners.delete(listener)
    },
    () => scene,
  )

// Evolve one of your Pokémon ('partner' or a Box index) into `evo` ({ to, name, form }) and play the
// scene (`item`: the evolution item used, or null for a level-up)
export function playEvolution(where, p, evo, item = null) {
  const from = partnerName(p)
  evolveOwned(where, evo.to, evo.name, evo.form ?? null)
  bumpStat('evolutions')
  setScene({
    fromId: p.form ?? p.id,
    toId: evo.form ?? evo.to,
    shiny: Boolean(p.shiny),
    from,
    to: evo.name,
    item,
    done: false,
  })
  buzzPhone([60, 60, 60, 60, 200])
  sfxEvolveCharge(3.4)
  setTimeout(() => {
    sfxEvolveDone()
    setScene((s) => s && { ...s, done: true })
    setTimeout(() => playPokemonCry({ id: evo.to, form: evo.form ?? null }), 1200)
  }, 3600)
}

/**
 * What `item` (an evolution stone, item or Link Cable) would evolve `p` into: { to, name, form,
 * label } or null. (A regional form evolves into its region's form when there is one; special
 * forms — Pikachu in a Cap, Partner Eevee… — never evolve.)
 */
export function evolutionWith(dexStats, item, p) {
  if (!dexStats || !p || !ITEMS[item]) return null
  return withForm(dexStats, ITEMS[item].kind === 'cable' ? tradeEvolution(dexStats, p.id) : itemEvolution(dexStats, p.id, item), p.form)
}

/** Use an evolution item on your partner (the Bag): it evolves, with the scene. false if it can't. */
export function applyEvolutionItem(dexStats, item, partner) {
  if (scene) return false
  const evo = evolutionWith(dexStats, item, partner)
  if (!evo || !spendItem(item)) return false
  playEvolution('partner', partner, evo, ITEMS[item].name)
  return true
}

/** Whether an evolution is playing now. */
export const useEvolving = () => Boolean(useScene())
