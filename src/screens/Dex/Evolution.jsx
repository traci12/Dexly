import { useEffect, useState } from 'react'

import { playCry } from '../../lib/cry.js'
import { formatName, formatNumber, loadEvolution, spriteUrl } from '../../lib/pokeapi.js'

const MAX_METHODS = 3

export default function Evolution({ chainUrl, currentId }) {
  const [result, setResult] = useState({ status: chainUrl ? 'loading' : 'none' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!chainUrl) return undefined
    const controller = new AbortController()
    loadEvolution(chainUrl, { signal: controller.signal })
      .then((data) => setResult({ status: 'ready', tree: data.tree }))
      .catch((error) => {
        if (error.name !== 'AbortError') setResult({ status: 'error', message: error.message })
      })
    return () => controller.abort()
  }, [chainUrl, attempt])

  if (result.status === 'none') return <p className="dex-message">No evolution data.</p>
  if (result.status === 'loading') return <p className="dex-message">Loading evolutions…</p>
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

  if (result.tree.children.length === 0)
    return (
      <div className="evo">
        <EvoCard node={result.tree} currentId={currentId} />
        <p className="evo__none">This Pokémon doesn’t evolve.</p>
      </div>
    )

  return (
    <div className="evo">
      <EvoNode node={result.tree} currentId={currentId} />
    </div>
  )
}

function EvoNode({ node, currentId }) {
  return (
    <div className="evo__node">
      <EvoCard node={node} currentId={currentId} />
      {node.children.length > 0 && (
        <div className={`evo__children${node.children.length > 1 ? ' is-branch' : ''}`}>
          {node.children.map((child) => (
            <div key={child.id} className="evo__branch">
              <Methods methods={child.methods} />
              <EvoNode node={child} currentId={currentId} />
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

function EvoCard({ node, currentId }) {
  const current = node.id === currentId
  return (
    <a
      className={`evo__card${current ? ' is-current' : ''}`}
      href={`#/dex/${node.id}`}
      aria-current={current ? 'page' : undefined}
      onClick={() => {
        if (!current) playCry(node.id)
      }}
    >
      <img src={spriteUrl(node.id)} alt="" width="72" height="72" loading="lazy" />
      <span className="evo__num">{formatNumber(node.id)}</span>
      <span className="evo__name">{formatName(node.name)}</span>
    </a>
  )
}
