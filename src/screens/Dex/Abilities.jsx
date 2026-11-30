import { useEffect, useState } from 'react'

import { formatName, loadAbility } from '../../lib/pokeapi.js'

/** The form's abilities with their descriptions (from PokéAPI's /ability, saved on the device). */
export default function Abilities({ abilities = [] }) {
  const key = abilities.map((a) => a.name).join('|')
  const [details, setDetails] = useState({})

  useEffect(() => {
    let alive = true
    for (const ability of abilities) {
      loadAbility(ability.name)
        .then((info) => alive && setDetails((d) => ({ ...d, [ability.name]: info })))
        .catch(() => alive && setDetails((d) => ({ ...d, [ability.name]: { failed: true } })))
    }
    return () => {
      alive = false
    }
    // `key` stands for `abilities`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  if (abilities.length === 0) return null
  return (
    <>
      <h2 className="entry-section">Abilities</h2>
      <ul className="ability-list">
        {abilities.map((ability) => {
          const info = details[ability.name]
          return (
            <li key={ability.name} className="ability">
              <span className="ability__head">
                <span className="ability__name">{info?.name ?? formatName(ability.name)}</span>
                {ability.hidden && <span className="ability__hidden">Hidden ability</span>}
              </span>
              {info ? (
                <p className="ability__text">{info.failed ? 'Description unavailable offline.' : info.text}</p>
              ) : (
                <span className="skeleton skeleton--line" />
              )}
            </li>
          )
        })}
      </ul>
    </>
  )
}
