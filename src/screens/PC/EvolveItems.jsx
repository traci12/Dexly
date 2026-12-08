import { useEffect, useState, useSyncExternalStore } from 'react'

import useBag from '../../hooks/useBag.js'
import useBox from '../../hooks/useBox.js'
import useTypewriter from '../../hooks/useTypewriter.js'
import { EVOLUTION_KINDS, ITEMS, itemSprite, ALL_ITEMS, spendItem } from '../../lib/bag.js'
import { buzzPhone } from '../../lib/buzz.js'
import { playPokemonCry } from '../../lib/cry.js'
import { loadDexStats, savedDexStats } from '../../lib/dexStats.js'
import { itemEvolution, nextEvolution, timeOfDay, tradeEvolution, withForm } from '../../lib/evolution.js'
import { evolveOwned, partnerName } from '../../lib/partner.js'
import { bumpStat } from '../../lib/trainerStats.js'
import { SPRITES } from '../../lib/pokeapi.js'
import { sfxEvolveCharge, sfxEvolveDone } from '../../lib/sfx.js'

const front = (id, shiny = false) => `${SPRITES}/${shiny ? 'shiny/' : ''}${id}.png`

// The evolution playing now. Kept outside the components: evolving your partner changes it,
// and the PC Box redraws for the new Pokémon while the scene plays on.
let scene = null // { fromId, toId, from, to, item, done }
const sceneListeners = new Set()
function setScene(next) {
  scene = typeof next === 'function' ? next(scene) : next
  sceneListeners.forEach((listener) => listener())
}
const useScene = () =>
  useSyncExternalStore(
    (listener) => {
      sceneListeners.add(listener)
      return () => sceneListeners.delete(listener)
    },
    () => scene,
  )

// Evolve one of your Pokémon ('partner' or a Box index) into `evo` ({ to, name, form }) and play the
// scene (`item`: the evolution item used, or null for a level-up)
function playEvolution(where, p, evo, item = null) {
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

/**
 * Pokémon in your Box that are ready to evolve — caught (or gifted) at or above the level they
 * evolve at, by day or night as their evolution needs — evolve when you open the PC Box, one
 * after another (the same rules as a level-up in the Adventure; see lib/evolution.js).
 */
export function BoxEvolutions() {
  const box = useBox()
  const playing = useScene()
  const [dexStats, setDexStats] = useState(savedDexStats)

  useEffect(() => {
    let alive = true
    loadDexStats()
      .then((data) => alive && setDexStats(data))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (!dexStats || playing) return undefined
    const ready = (p) =>
      withForm(dexStats, nextEvolution(dexStats, p.id, p.level, { affection: p.affection ?? 0, time: timeOfDay() }), p.form)
    const index = box.findIndex((p) => ready(p))
    if (index < 0) return undefined
    const timer = setTimeout(() => {
      const p = box[index]
      const evo = ready(p)
      if (evo) playEvolution(index, p, evo)
    }, 1500)
    return () => clearTimeout(timer)
  }, [dexStats, box, playing])

  return null
}

/**
 * Evolution stones, evolution items and Link Cables from your Bag: pick one of your Pokémon
 * (partner or Box) that it works on, and watch it evolve.
 */
export default function EvolveItems({ partner }) {
  const bag = useBag()
  const [dexStats, setDexStats] = useState(savedDexStats)
  const playing = useScene()

  useEffect(() => {
    let alive = true
    loadDexStats()
      .then((data) => alive && setDexStats(data))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  // only for your partner: the items that would evolve it (to evolve one in your Box, make it your partner)
  const yours = [{ where: 'partner', p: partner }]
  // (a regional form evolves into its region's form when there is one; special forms — Pikachu
  // in a Cap, Partner Eevee… — never evolve)
  const evolveWith = (item, p) => evolutionWith(dexStats, item, p)
  // only items your partner can use right now (none: the section is hidden)
  const items = ALL_ITEMS.filter(
    (id) => EVOLUTION_KINDS.has(ITEMS[id].kind) && bag.items[id] && yours.some(({ p }) => evolveWith(id, p)),
  )
  if (!items.length) return null

  const use = (item, where, p, evo) => {
    if (!spendItem(item)) return
    playEvolution(where, p, evo, ITEMS[item].name)
  }

  return (
    <div className="evo-items">
      <span className="partner-moves__title">Use an evolution item</span>
      {items.map((item) => {
        const able = yours.map((y) => ({ ...y, evo: evolveWith(item, y.p) })).filter((y) => y.evo)
        return (
          <div key={item} className="evo-item">
            <span className="evo-item__head">
              <img src={itemSprite(item)} alt="" width="30" height="30" />
              <b>{ITEMS[item].name}</b>
              <small>×{bag.items[item]}</small>
            </span>
            {able.map(({ where, p, evo }) => (
              <button
                key={`${where}`}
                type="button"
                className="evo-item__use"
                onClick={() => use(item, where, p, evo)}
                disabled={Boolean(playing)}
              >
                <img src={front(p.form ?? p.id, p.shiny)} alt="" width="40" height="40" />
                {partnerName(p)} → {evo.label ?? evo.name}
              </button>
            ))}
          </div>
        )
      })}
    </div>
  )
}

/** The evolution scene, over the whole phone screen (render once, outside the PC Box). */
export function EvolveSceneHost() {
  const playing = useScene()
  if (!playing) return null
  return <EvolveScene scene={playing} onClose={() => playing.done && setScene(null)} />
}

function EvolveScene({ scene, onClose }) {
  const line = scene.done
    ? `Congratulations! Your ${scene.from} evolved into ${scene.to}! KZZZT!`
    : scene.item
      ? `You used the ${scene.item}! What? ${scene.from} is evolving! Bzzt-bzzt!`
      : `What? ${scene.from} is evolving! Bzzt-bzzt!`
  const rotom = useTypewriter(line, { voice: true })
  return (
    <div className="evo-scene" role="dialog" aria-label="Evolution" onClick={onClose}>
      <div className={`evolve${scene.done ? ' is-done' : ''}`}>
        <img src={front(scene.done ? scene.toId : scene.fromId, scene.shiny)} alt="" crossOrigin="anonymous" />
      </div>
      <p className="adventure__line evo-scene__line" aria-live="polite">
        {rotom.shown}
      </p>
      {scene.done && <span className="evo-scene__tap">Tap to continue</span>}
    </div>
  )
}
