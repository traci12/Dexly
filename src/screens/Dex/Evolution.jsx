import { useEffect, useState } from 'react'

import CardArt from '../../components/CardArt.jsx'
import { cryUrl, queueCry } from '../../lib/cry.js'
import { formatName, formatNumber, loadEvolution } from '../../lib/pokeapi.js'
import { sizeScale } from '../../lib/size.js'

const MAX_METHODS = 3

// Does this line (root and everything below) contain the Pokémon/form being viewed?
const contains = (node, id, form) =>
  (node.id === id && (node.form?.key ?? null) === form) || node.children.some((c) => contains(c, id, form))

export default function Evolution({ chainUrl, currentId, currentForm = null, shiny = false }) {
  const [result, setResult] = useState({ status: chainUrl ? 'loading' : 'none' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!chainUrl) return undefined
    const controller = new AbortController()
    loadEvolution(chainUrl, { signal: controller.signal })
      .then((data) => setResult({ status: 'ready', roots: data.roots }))
      .catch((error) => {
        if (error.name !== 'AbortError') setResult({ status: 'error', message: error.message })
      })
    return () => controller.abort()
  }, [chainUrl, attempt])

  if (result.status === 'none') return <p className="dex-message">No evolution data.</p>
  if (result.status === 'loading')
    return (
      <div className="evo" aria-busy="true" aria-label="Loading evolutions">
        {[0, 1, 2].map((i) => (
          <div key={i} className="evo__node">
            {i > 0 && <span className="skeleton skeleton--arrow" />}
            <span className="skeleton skeleton--evo-card" />
          </div>
        ))}
      </div>
    )
  if (result.status === 'error')
    return (
      <div className="dex-message">
        <p className="dex-message__title">Couldn’t load evolutions</p>
        <p>{result.message}</p>
        <button
          type="button"
          className="dex-message__retry"
          onClick={() => {
            setResult({ status: 'loading' })
            setAttempt((n) => n + 1)
          }}
        >
          Try again
        </button>
      </div>
    )

  // The line with the form you're viewing goes first (e.g. the Hisuian line for Hisuian Growlithe).
  const roots = [...result.roots].sort(
    (a, b) => contains(b, currentId, currentForm) - contains(a, currentId, currentForm),
  )
  const current = { id: currentId, form: currentForm, shiny }
  const evolves = roots.some((r) => r.children.length > 0)

  return (
    <div className="evo">
      {roots.map((root) => (
        <section
          key={root.form?.key ?? root.name}
          className={`evo__line${roots.length > 1 ? ' is-multi' : ''}${
            contains(root, currentId, currentForm) ? ' is-current-line' : ''
          }`}
          aria-label={root.form ? `${root.form.label} ${formatName(root.name)} line` : undefined}
        >
          {roots.length > 1 && (
            <h3 className="evo__line-title">{root.form ? `${root.form.label} form` : 'Original form'}</h3>
          )}
          <EvoNode node={root} current={current} />
          {root.children.length === 0 && (
            <p className="evo__none">{evolves ? 'Doesn’t evolve in this form.' : 'This Pokémon doesn’t evolve.'}</p>
          )}
        </section>
      ))}
    </div>
  )
}

function EvoNode({ node, current }) {
  return (
    <div className="evo__node">
      <EvoCard node={node} current={current} />
      {node.children.length > 0 && (
        <div className={`evo__children${node.children.length > 1 ? ' is-branch' : ''}`}>
          {node.children.map((child) => (
            <div key={`${child.id}-${child.form?.key ?? ''}`} className="evo__branch">
              <Methods methods={child.methods} />
              <EvoNode node={child} current={current} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function Methods({ methods }) {
  const [expanded, setExpanded] = useState(false)
  const shown = expanded ? methods : methods.slice(0, MAX_METHODS)
  return (
    <div className="evo__arrow">
      <span className="evo__arrow-icon" aria-hidden="true">
        ↓
      </span>
      <ul className="evo__methods">
        {shown.length === 0 && <li>Special condition</li>}
        {shown.map((method, i) => (
          <li key={method}>
            {i > 0 && <span className="evo__or">or </span>}
            {method}
          </li>
        ))}
      </ul>
      {methods.length > MAX_METHODS && (
        <button type="button" className="evo__more" onClick={() => setExpanded((v) => !v)}>
          {expanded ? 'Show less' : `+${methods.length - MAX_METHODS} more`}
        </button>
      )}
    </div>
  )
}

function EvoCard({ node, current }) {
  const isCurrent = node.id === current.id && (node.form?.key ?? null) === current.form
  const pokemonId = node.form?.pokemonId ?? node.id
  const href = node.form ? `#/dex/${node.id}/${encodeURIComponent(node.form.key)}` : `#/dex/${node.id}`
  return (
    <a
      className={`evo__card${isCurrent ? ' is-current' : ''}`}
      href={href}
      aria-current={isCurrent ? 'page' : undefined}
      onClick={() => {
        // Plays on that Pokémon's page once its data and picture have loaded.
        if (!isCurrent) queueCry(node.id, cryUrl(pokemonId))
      }}
    >
      <CardArt
        id={pokemonId}
        candidates={node.form?.art}
        size={72}
        shiny={current.shiny}
        // True to size, so each evolution visibly grows (Charmander → Charizard).
        scale={sizeScale(node.heightM)}
      />
      <span className="evo__num">{formatNumber(node.id)}</span>
      <span className="evo__name">{formatName(node.name)}</span>
      {node.form && <span className="evo__form">{node.form.label}</span>}
    </a>
  )
}
