import { useEffect, useState, useSyncExternalStore } from 'react'

import useBag from '../../hooks/useBag.js'
import useBox from '../../hooks/useBox.js'
import useTypewriter from '../../hooks/useTypewriter.js'
import { EVOLUTION_KINDS, ITEMS, itemSprite, ALL_ITEMS, spendItem } from '../../lib/bag.js'
import { buzzPhone } from '../../lib/buzz.js'
import { playCry } from '../../lib/cry.js'
import { loadDexStats, savedDexStats } from '../../lib/dexStats.js'
import { itemEvolution, tradeEvolution, withForm } from '../../lib/evolution.js'
import { evolveOwned, partnerName } from '../../lib/partner.js'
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

/**
 * Evolution stones, evolution items and Link Cables from your Bag: pick one of your Pokémon
 * (partner or Box) that it works on, and watch it evolve.
 */
export default function EvolveItems({ partner }) {
  const bag = useBag()
  const box = useBox()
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

  const yours = [{ where: 'partner', p: partner }, ...box.map((p, i) => ({ where: i, p }))]
  // (a regional form evolves into its region's form when there is one; special forms — Pikachu
  // in a Cap, Partner Eevee… — never evolve)
  const evolutionWith = (item, p) =>
    withForm(
      dexStats,
      ITEMS[item].kind === 'cable' ? tradeEvolution(dexStats, p.id) : itemEvolution(dexStats, p.id, item),
      p.form,
    )
  // only items one of your Pokémon can use right now (none: the section is hidden)
  const items = ALL_ITEMS.filter(
    (id) => EVOLUTION_KINDS.has(ITEMS[id].kind) && bag.items[id] && yours.some(({ p }) => evolutionWith(id, p)),
  )
  if (!items.length) return null

  const use = (item, where, p, evo) => {
    if (!spendItem(item)) return
    const from = partnerName(p)
    evolveOwned(where, evo.to, evo.name, evo.form ?? null)
    setScene({
      fromId: p.form ?? p.id,
      toId: evo.form ?? evo.to,
      shiny: Boolean(p.shiny),
      from,
      to: evo.name,
      item: ITEMS[item].name,
      done: false,
    })
    buzzPhone([60, 60, 60, 60, 200])
    sfxEvolveCharge(3.4)
    setTimeout(() => {
      sfxEvolveDone()
      setScene((s) => s && { ...s, done: true })
      setTimeout(() => playCry(evo.to), 1200)
    }, 3600)
  }

  return (
    <div className="evo-items">
      <span className="partner-moves__title">Use an evolution item</span>
      {items.map((item) => {
        const able = yours.map((y) => ({ ...y, evo: evolutionWith(item, y.p) })).filter((y) => y.evo)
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
                {where === 'partner' && <small>Partner</small>}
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
    : `You used the ${scene.item}! What? ${scene.from} is evolving! Bzzt-bzzt!`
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
