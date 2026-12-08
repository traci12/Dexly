import alola from '../assets/regions/alola.png'
import all from '../assets/regions/all.svg'
import galar from '../assets/regions/galar.png'
import hisui from '../assets/regions/hisui.png'
import hoenn from '../assets/regions/hoenn.png'
import johto from '../assets/regions/johto.png'
import kalos from '../assets/regions/kalos.png'
import kanto from '../assets/regions/kanto.png'
import paldea from '../assets/regions/paldea.png'
import sinnoh from '../assets/regions/sinnoh.png'
import unova from '../assets/regions/unova.png'
import './RegionIcon.css'

// Each region's own Pokédex device (Kanto's, Johto's… Alola's Rotom Dex, Galar's Rotom Phone),
// as a round badge in Dexly's red — white line art drawn through a mask, so it takes any colour.
// 'all' is a Poké Ball. Inside an `.is-on` button it turns yellow.
const ICONS = { all, kanto, johto, hoenn, sinnoh, unova, kalos, alola, galar, hisui, paldea }

export default function RegionIcon({ region, size = 52 }) {
  const url = ICONS[region] ?? ICONS.all
  return (
    <span className="region-icon" style={{ '--size': `${size}px`, '--icon': `url("${url}")` }} aria-hidden="true" />
  )
}
