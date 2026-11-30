import { useEffect, useState } from 'react'

import useTypewriter from '../../hooks/useTypewriter.js'
import { defenseMultipliers, loadType, SPRITES } from '../../lib/pokeapi.js'
import { typeStyle } from '../../lib/types.js'

const cap = (word) => word.charAt(0).toUpperCase() + word.slice(1)
const list = (words) =>
  words.length <= 1 ? words.join('') : `${words.slice(0, -1).join(', ')} or ${words[words.length - 1]}`
const LABEL = { 4: '×4', 2: '×2', 0.5: '×½', 0.25: '×¼', 0: '×0' }

// Rotom's battle tip for this Pokémon.
function battleTip(name, mult) {
  const by = (m) => Object.keys(mult).filter((t) => mult[t] === m).map(cap)
  const x4 = by(4)
  const x2 = by(2)
  const immune = by(0)
  const parts = []
  if (x4.length) parts.push(`Bzzt! ${list(x4)} moves do ×4 damage to ${name}! Use them! Zzt!`)
  else if (x2.length) parts.push(`Zzt! Hit ${name} with ${list(x2.slice(0, 3))} moves: super effective!`)
  else parts.push(`Bzzt… ${name} has no weaknesses?! Tough one!`)
  if (immune.length) parts.push(`Careful: ${list(immune)} moves won’t affect it at all!`)
  return parts.join(' ')
}

/**
 * Battle matchups for the shown form's `types`: what it's weak to (×4, ×2), what it resists
 * (×½, ×¼), what can't touch it (×0), and what its own types hit super effectively — with a
 * tip from Rotom. Type data comes from PokéAPI's /type (saved on the device).
 */
export default function Matchups({ name, types }) {
  const key = types.join('/')
  const [result, setResult] = useState({ key: null })

  useEffect(() => {
    let alive = true
    Promise.all(types.map((type) => loadType(type)))
      .then((data) => alive && setResult({ key, status: 'ready', data, mult: defenseMultipliers(data) }))
      .catch((error) => alive && setResult({ key, status: 'error', message: error.message }))
    return () => {
      alive = false
    }
    // `key` stands for `types`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const ready = result.key === key && result.status === 'ready'
  const { shown } = useTypewriter(ready ? battleTip(name, result.mult) : '')

  if (result.key === key && result.status === 'error')
    return (
      <div className="dex-message">
        <p className="dex-message__title">Couldn’t load type matchups</p>
        <p>{result.message}</p>
      </div>
    )
  if (!ready)
    return (
      <div className="matchups" aria-busy="true">
        <span className="skeleton skeleton--tip" />
        <span className="skeleton skeleton--label" />
        <span className="skeleton skeleton--chips" />
      </div>
    )

  const { mult, data } = result
  const group = (values) =>
    values.flatMap((m) =>
      Object.keys(mult)
        .filter((t) => mult[t] === m)
        .map((t) => ({ type: t, m })),
    )
  const sections = [
    { title: 'Weak to', hint: 'takes extra damage', items: group([4, 2]) },
    { title: 'Resists', hint: 'takes less damage', items: group([0.5, 0.25]) },
    { title: 'Immune to', hint: 'takes no damage', items: group([0]) },
  ]

  return (
    <div className="matchups">
      <div className="rotom-tip">
        <img src={`${SPRITES}/other/showdown/479.gif`} alt="" crossOrigin="anonymous" draggable="false" />
        <p className="rotom-tip__bubble" aria-live="polite">
          <span className="rotom-tip__name">Rotom</span>
          {shown}
        </p>
      </div>

      {sections.map(
        (section) =>
          section.items.length > 0 && (
            <section key={section.title}>
              <h2 className="entry-section">
                {section.title} <span className="entry-section__hint">{section.hint}</span>
              </h2>
              <ul className="matchup-list">
                {section.items.map(({ type, m }) => (
                  <li key={type} className="matchup" style={typeStyle(type)}>
                    {type}
                    <b>{LABEL[m]}</b>
                  </li>
                ))}
              </ul>
            </section>
          ),
      )}

      <h2 className="entry-section">
        Strong against <span className="entry-section__hint">its own types’ moves hit ×2</span>
      </h2>
      {data.map((type) => (
        <div key={type.name} className="strong-row">
          <span className="type-badge" style={typeStyle(type.name)}>
            {type.name}
          </span>
          <span className="strong-row__arrow" aria-hidden="true">
            →
          </span>
          {type.to.double.length > 0 ? (
            <ul className="matchup-list">
              {type.to.double.map((t) => (
                <li key={t} className="matchup matchup--small" style={typeStyle(t)}>
                  {t}
                </li>
              ))}
            </ul>
          ) : (
            <span className="strong-row__none">Nothing takes ×2</span>
          )}
        </div>
      ))}
    </div>
  )
}
