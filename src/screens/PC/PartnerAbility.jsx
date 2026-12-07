import { useEffect, useState } from 'react'

import useBag from '../../hooks/useBag.js'
import { abilityAt, abilityList, abilityName, capsuleSwap, patchSwap } from '../../lib/abilities.js'
import { ITEMS, itemSprite, spendItem } from '../../lib/bag.js'
import { loadDexStats, savedDexStats } from '../../lib/dexStats.js'
import { partnerName, setPartnerAbility } from '../../lib/partner.js'
import { loadAbility } from '../../lib/pokeapi.js'
import { sfxGift } from '../../lib/sfx.js'

/**
 * Your partner's ability (PC Box card): its name and what it does, whether it's the hidden one,
 * and — with an Ability Capsule or Ability Patch in your Bag — switching it.
 */
export default function PartnerAbility({ partner }) {
  const bag = useBag()
  const [dexStats, setDexStats] = useState(savedDexStats)
  const [info, setInfo] = useState(null) // { name, text } of the shown ability
  const [changed, setChanged] = useState(null) // a line after using an item

  useEffect(() => {
    let alive = true
    loadDexStats()
      .then((data) => alive && setDexStats(data))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  const list = abilityList(dexStats, partner.id, partner.form)
  const current = abilityAt(list, partner.abilitySlot ?? 1)
  const abilityId = current?.name

  useEffect(() => {
    if (!abilityId) return undefined
    let alive = true
    loadAbility(abilityId)
      .then((a) => alive && setInfo({ ...a, id: abilityId }))
      .catch(() => alive && setInfo({ id: abilityId, name: abilityName(abilityId), text: '' }))
    return () => {
      alive = false
    }
  }, [abilityId])

  if (!current) return null
  const shown = info?.id === current.name ? info : { name: abilityName(current.name), text: '' }
  const name = partnerName(partner)
  const options = [
    ['ability-capsule', capsuleSwap(list, current)],
    ['ability-patch', patchSwap(list, current)],
  ].filter(([id, next]) => bag.items[id] && next)

  const use = (id, next) => {
    if (!spendItem(id)) return
    setPartnerAbility(next.slot)
    sfxGift(true)
    setChanged(`${name}’s ability changed to ${abilityName(next.name)}!`)
  }

  return (
    <div className="partner-ability">
      <span className="partner-moves__title">Ability</span>
      <div className="partner-ability__card">
        <b>
          {shown.name}
          {current.hidden && <span className="partner-ability__hidden">Hidden ability</span>}
        </b>
        {shown.text && <p>{shown.text}</p>}
      </div>
      {changed && <p className="partner-ability__changed">{changed}</p>}
      {options.map(([id, next]) => (
        <button key={id} type="button" className="bag-item partner-ability__use" onClick={() => use(id, next)}>
          <img src={itemSprite(id)} alt="" width="30" height="30" />
          <span>
            Use {ITEMS[id].name}
            <small className="held__note">
              {abilityName(current.name)} → {abilityName(next.name)}
              {next.hidden ? ' (hidden)' : ''}
            </small>
          </span>
          <small>×{bag.items[id]}</small>
        </button>
      ))}
    </div>
  )
}
