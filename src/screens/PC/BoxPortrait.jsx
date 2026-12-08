import { ITEMS, itemSprite } from '../../lib/bag.js'
import { gmaxOf } from '../../lib/gmax.js'
import { heldIds, isExperimentchu, megaFits, OGERPON } from '../../lib/held.js'
import { SPRITES } from '../../lib/pokeapi.js'
import { breatheOffset, breatheSeconds } from '../../lib/size.js'
import { STELLAR_RAINBOW, TERA_COLORS, TERAPAGOS, TERAPAGOS_STELLAR } from '../../lib/tera.js'
import { TERA_CROWNS } from '../../components/teraCrowns.js'
import { TYPE_COLORS } from '../../lib/types.js'

// A Pokémon's picture in the PC Box list, showing what it holds:
// - its held items' icons in the corner (it can hold up to 6; their effects all show together)
// - the form it can turn into, as a silhouette behind it: its Mega form (holding its Mega Stone),
//   its Gigantamax form (Max Soup), Ash-Greninja (Battle Bond), Terapagos's Stellar Form (Stellar
//   Tera Shard), Ogerpon's masked forms (a mask)
// - a Z-Crystal: a flickering aura in the crystal's type colour, like a Super Saiyan
// - a Tera Shard: it turns crystalline — facets and a shine sweeping across it, crystal shards
//   twinkling around it — with its Tera Jewel crown floating above it, as a silhouette in the Tera
//   Type's colour (Terapagos: only the Stellar Tera Shard; its Tera Type is locked to Stellar)
// - shiny: little stars twinkling around it
// - the Seed of Mastery: an old-film look (sepia, grain, flicker, scratches), switching between
//   Strong Style and Agile Style
// It breathes like the Pokédex's cards, each at its own pace.

const ASH_GRENINJA = 10117
const still = (id, shiny = false) => `${SPRITES}/${shiny ? 'shiny/' : ''}${id}.png`

/** The forms it could turn into (silhouettes): [{ id, kind }] — from all its held items */
function ghostsOf(p, items) {
  const ghosts = []
  for (const item of items) {
    if (item.kind === 'mega' && megaFits(item, p)) ghosts.push({ id: item.megaForm, kind: 'mega' })
    if (item.effect === 'max-soup') {
      const gmax = gmaxOf(p)
      // (Experimentchu Dynamaxes: a huge silhouette of itself)
      if (gmax) ghosts.push({ id: gmax.id, kind: 'gmax' })
      else if (isExperimentchu(p)) ghosts.push({ id: p.form ?? p.id, kind: 'gmax' })
    }
    if (p.id === TERAPAGOS && item.id === 'stellar-tera-shard') ghosts.push({ id: TERAPAGOS_STELLAR, kind: 'tera' })
    if (p.id === OGERPON && item.maskForm) ghosts.push({ id: item.maskForm, kind: `mask-${item.id}` })
  }
  if (p.id === 658 && p.ability === 'battle-bond') ghosts.push({ id: ASH_GRENINJA, kind: 'bond' })
  return ghosts
}

// (`heldBelow`: its held items in a row under the picture, however many; `showHeld` false: none —
// the PC Box's card shows them by its name instead, with HeldIcons)
export default function BoxPortrait({ p, heldBelow = false, showHeld = true }) {
  const items = heldIds(p)
    .map((id) => (ITEMS[id] ? { id, ...ITEMS[id] } : null))
    .filter(Boolean)
  const ghosts = ghostsOf(p, items)
  const zItem = items.find((i) => i.zType)
  const aura = zItem ? TYPE_COLORS[zItem.zType]?.bg : null
  const vintage = items.some((i) => i.effect === 'seed-of-mastery')
  const tera = items.find((i) => i.kind === 'tera' && (p.id !== TERAPAGOS || i.teraType === 'stellar'))
  const crown = tera?.teraType ?? null
  const rainbow = `linear-gradient(135deg, ${STELLAR_RAINBOW.join(', ')})`
  const src = still(p.form ?? p.id, p.shiny)
  const seconds = breatheSeconds(null, p.form ?? p.id)
  const style = {
    '--breathe-dur': `${seconds}s`,
    '--breathe-delay': `${breatheOffset(p.form ?? p.id, seconds)}s`,
    ...(aura || crown ? { '--aura-mask': `url("${src}")` } : {}),
    ...(aura ? { '--aura': aura } : {}),
    ...(crown
      ? {
          '--crown-mask': `url("${TERA_CROWNS[crown]}")`,
          '--crown-color': crown === 'stellar' ? rainbow : TERA_COLORS[crown][0],
          '--crown-glow': TERA_COLORS[crown][1],
          '--tera-a': crown === 'stellar' ? '#8a6bff' : TERA_COLORS[crown][0],
          '--tera-b': TERA_COLORS[crown][1],
          '--tera-fill':
            crown === 'stellar'
              ? rainbow
              : `linear-gradient(135deg, ${TERA_COLORS[crown][1]}, ${TERA_COLORS[crown][0]})`,
        }
      : {}),
  }
  return (
    <span className={`box-portrait${items.length > 2 || heldBelow ? ' has-many' : ''}`}>
      <span
        className={`box-art${vintage ? ' is-vintage' : ''}${aura ? ' has-aura' : ''}${crown ? ' is-tera' : ''}`}
        style={style}
      >
        {ghosts.map((g) => (
          <img
            key={g.id}
            className={`box-art__ghost is-${g.kind}`}
            src={still(g.id)}
            alt=""
            width="96"
            height="96"
            loading="lazy"
            crossOrigin="anonymous"
            draggable="false"
          />
        ))}
        <span className="box-art__body">
          {aura && (
            <span className="box-art__aura" aria-hidden="true">
              <span className="box-art__aura-glow" />
              {Array.from({ length: 7 }, (_, i) => (
                <span key={i} className="box-art__flame" style={{ '--i': i }} />
              ))}
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} className="box-art__spark" style={{ '--i': i }} />
              ))}
            </span>
          )}
          <img
            className="box-art__img"
            src={src}
            alt=""
            width="96"
            height="96"
            loading="lazy"
            crossOrigin="anonymous"
            draggable="false"
          />
          {crown && <span className="box-art__crystal" aria-hidden="true" />}
        </span>
        {crown && (
          <span className="box-art__shards" aria-hidden="true">
            {Array.from({ length: 6 }, (_, i) => (
              <span key={i} style={{ '--i': i }} />
            ))}
          </span>
        )}
        {p.shiny && (
          <span className="box-art__shiny" aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i} style={{ '--i': i }} />
            ))}
          </span>
        )}
        {crown && <span className={`box-art__crown is-${crown}`} aria-hidden="true" />}
        {vintage && (
          <span className="box-art__filmframe" aria-hidden="true">
            <span className="box-art__film" />
          </span>
        )}
        {vintage && (
          <span className="box-art__styles" aria-hidden="true">
            <span className="is-strong">Strong Style</span>
            <span className="is-agile">Agile Style</span>
          </span>
        )}
      </span>
      {showHeld && items.length > 0 && (
        <span className={`box-art__held-list${items.length > 2 || heldBelow ? ' is-many' : ''}`}>
          {items.map((i) => (
            <img
              key={i.id}
              className="box-art__held"
              src={itemSprite(i.id)}
              alt={i.name}
              title={i.name}
              width="24"
              height="24"
            />
          ))}
        </span>
      )}
    </span>
  )
}

/** A Pokémon's held items' icons in a row (the PC Box's card, under its level). */
export function HeldIcons({ p }) {
  const items = heldIds(p)
    .map((id) => (ITEMS[id] ? { id, ...ITEMS[id] } : null))
    .filter(Boolean)
  if (!items.length) return null
  return (
    <span className="box-art__held-list is-many is-inline">
      {items.map((i) => (
        <img key={i.id} className="box-art__held" src={itemSprite(i.id)} alt={i.name} title={i.name} width="24" height="24" />
      ))}
    </span>
  )
}
