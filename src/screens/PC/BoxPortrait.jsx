import { ITEMS, itemSprite } from '../../lib/bag.js'
import { gmaxOf } from '../../lib/gmax.js'
import { megaFits, OGERPON } from '../../lib/held.js'
import { SPRITES } from '../../lib/pokeapi.js'
import { breatheOffset, breatheSeconds } from '../../lib/size.js'
import { STELLAR_RAINBOW, TERA_COLORS, TERAPAGOS, TERAPAGOS_STELLAR } from '../../lib/tera.js'
import { TERA_CROWNS } from '../../components/teraCrowns.js'
import { TYPE_COLORS } from '../../lib/types.js'

// A Pokémon's picture in the PC Box list, showing what it holds:
// - its held item's icon in the corner
// - the form it can turn into, as a silhouette behind it: its Mega form (holding its Mega Stone),
//   its Gigantamax form (Max Soup), Ash-Greninja (Battle Bond), Terapagos's Stellar Form (Stellar
//   Tera Shard), Ogerpon's masked forms (a mask)
// - a Z-Crystal: a flickering aura in the crystal's type colour, like a Super Saiyan
// - a Tera Shard (when it has no Tera form to show): its Tera Jewel crown floating above it, as a
//   silhouette in the Tera Type's colour
// - the Seed of Mastery: an old-film look (sepia, grain, flicker, scratches), switching between
//   Strong Style and Agile Style
// It breathes like the Pokédex's cards, each at its own pace.

const ASH_GRENINJA = 10117
const still = (id, shiny = false) => `${SPRITES}/${shiny ? 'shiny/' : ''}${id}.png`

/** The forms it could turn into (silhouettes): [{ id, kind }] */
function ghostsOf(p, item) {
  const ghosts = []
  if (item?.kind === 'mega' && megaFits(item, p)) ghosts.push({ id: item.megaForm, kind: 'mega' })
  if (item?.effect === 'max-soup') {
    const gmax = gmaxOf(p)
    if (gmax) ghosts.push({ id: gmax.id, kind: 'gmax' })
  }
  if (p.id === 658 && p.ability === 'battle-bond') ghosts.push({ id: ASH_GRENINJA, kind: 'bond' })
  if (p.id === TERAPAGOS && p.held === 'stellar-tera-shard') ghosts.push({ id: TERAPAGOS_STELLAR, kind: 'tera' })
  if (p.id === OGERPON && item?.maskForm) ghosts.push({ id: item.maskForm, kind: `mask-${p.held}` })
  return ghosts
}

export default function BoxPortrait({ p }) {
  const item = p.held ? ITEMS[p.held] : null
  const ghosts = ghostsOf(p, item)
  const aura = item?.zType ? TYPE_COLORS[item.zType]?.bg : null
  const vintage = item?.effect === 'seed-of-mastery'
  const crown = item?.kind === 'tera' && !ghosts.some((g) => g.kind === 'tera') ? item.teraType : null
  const src = still(p.form ?? p.id, p.shiny)
  const seconds = breatheSeconds(null, p.form ?? p.id)
  const style = {
    '--breathe-dur': `${seconds}s`,
    '--breathe-delay': `${breatheOffset(p.form ?? p.id, seconds)}s`,
    ...(aura ? { '--aura': aura, '--aura-mask': `url("${src}")` } : {}),
    ...(crown
      ? {
          '--crown-mask': `url("${TERA_CROWNS[crown]}")`,
          '--crown-color': crown === 'stellar' ? `linear-gradient(135deg, ${STELLAR_RAINBOW.join(', ')})` : TERA_COLORS[crown][0],
          '--crown-glow': TERA_COLORS[crown][1],
        }
      : {}),
  }
  return (
    <span className={`box-art${vintage ? ' is-vintage' : ''}${aura ? ' has-aura' : ''}`} style={style}>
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
        <img className="box-art__img" src={src} alt="" width="96" height="96" loading="lazy" crossOrigin="anonymous" draggable="false" />
      </span>
      {crown && <span className={`box-art__crown is-${crown}`} aria-hidden="true" />}
      {vintage && <span className="box-art__film" aria-hidden="true" />}
      {vintage && (
        <span className="box-art__styles" aria-hidden="true">
          <span className="is-strong">Strong Style</span>
          <span className="is-agile">Agile Style</span>
        </span>
      )}
      {item && <img className="box-art__held" src={itemSprite(p.held)} alt={item.name} title={item.name} width="24" height="24" />}
    </span>
  )
}
