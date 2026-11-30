import { useEffect, useLayoutEffect, useMemo, useState } from 'react'

import Icon from '../../components/Icon.jsx'
import { playCry } from '../../lib/cry.js'
import { formatName, formatNumber, loadDexList, spriteUrl } from '../../lib/pokeapi.js'
import './Dex.css'

// Kept between visits so coming back from an entry restores the filters and scroll position.
const memory = { query: '', gen: null, scrollY: 0 }

function matches(item, query) {
  if (/^\d+$/.test(query)) return String(item.id).startsWith(String(Number(query)))
  return item.name.includes(query.replace(/\s+/g, '-'))
}

export default function DexList() {
  const [result, setResult] = useState({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [query, setQuery] = useState(memory.query)
  const [gen, setGen] = useState(memory.gen)

  useEffect(() => {
    const controller = new AbortController()
    loadDexList({ signal: controller.signal })
      .then((data) => setResult({ status: 'ready', ...data }))
      .catch((error) => {
        if (error.name !== 'AbortError') setResult({ status: 'error', message: error.message })
      })
    return () => controller.abort()
  }, [attempt])

  // Remember scroll position; restore it once the list is on screen.
  useEffect(() => {
    const onScroll = () => {
      memory.scrollY = window.scrollY
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useLayoutEffect(() => {
    if (result.status === 'ready') window.scrollTo(0, memory.scrollY)
  }, [result.status])

  const visible = useMemo(() => {
    if (result.status !== 'ready') return []
    const q = query.trim().toLowerCase().replace(/^#/, '')
    return result.items.filter(
      (item) => (gen === null || item.gen === gen) && (!q || matches(item, q)),
    )
  }, [result, query, gen])

  const resetScroll = () => {
    memory.scrollY = 0
    window.scrollTo(0, 0)
  }

  const chooseGen = (id) => {
    setGen(id)
    memory.gen = id
    resetScroll()
  }

  const retry = () => {
    setResult({ status: 'loading' })
    setAttempt((n) => n + 1)
  }

  const activeGen = result.generations?.find((g) => g.id === gen)

  return (
    <div className="app">
      <header className="dex-header">
        <div className="dex-header__top">
          <a className="icon-btn" href="#/" aria-label="Home">
            <Icon name="back" />
          </a>
          <div className="dex-header__titles">
            <h1 className="dex-header__title">Dexly</h1>
            <p className="dex-header__meta" role="status">
              {result.status === 'ready' &&
                `${visible.length} Pokémon${activeGen ? ` · ${activeGen.region || `Gen ${activeGen.label}`}` : ''} · ${
                  result.source === 'cache' ? 'Saved on device' : 'Downloaded & saved'
                }`}
              {result.status === 'loading' && 'Loading from PokéAPI…'}
              {result.status === 'error' && 'Connection failed'}
            </p>
          </div>
        </div>

        <label className="search">
          <Icon name="search" size={20} />
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              memory.query = event.target.value
              resetScroll()
            }}
            placeholder="Search name or number"
            aria-label="Search by name or number"
            autoComplete="off"
            spellCheck="false"
          />
          {query && (
            <button
              type="button"
              className="search__clear"
              aria-label="Clear search"
              onClick={() => {
                setQuery('')
                memory.query = ''
              }}
            >
              <Icon name="close" size={16} />
            </button>
          )}
        </label>

        {result.status === 'ready' && (
          <div className="gen-filter" role="group" aria-label="Filter by generation">
            <button
              type="button"
              className="gen-chip"
              aria-pressed={gen === null}
              onClick={() => chooseGen(null)}
            >
              All
            </button>
            {result.generations.map((g) => (
              <button
                key={g.id}
                type="button"
                className="gen-chip"
                aria-pressed={gen === g.id}
                onClick={() => chooseGen(g.id)}
              >
                Gen {g.label}
                {g.region && <span className="gen-chip__region">{g.region}</span>}
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="dex-body">
        {result.status === 'loading' && <p className="dex-message">Loading Pokémon…</p>}

        {result.status === 'error' && (
          <div className="dex-message">
            <p className="dex-message__title">Couldn’t reach PokéAPI</p>
            <p>{result.message}</p>
            <button type="button" className="dex-message__retry" onClick={retry}>
              Try again
            </button>
          </div>
        )}

        {result.status === 'ready' && visible.length === 0 && (
          <p className="dex-message">No Pokémon match “{query}”.</p>
        )}

        {result.status === 'ready' && visible.length > 0 && (
          <ul className="dex-grid">
            {visible.map((item) => (
              <li key={item.id}>
                <a className="dex-card" href={`#/dex/${item.id}`} onClick={() => playCry(item.id)}>
                  <span className="dex-card__num">{formatNumber(item.id)}</span>
                  <span className="dex-card__art">
                    <img
                      src={spriteUrl(item.id)}
                      alt=""
                      width="96"
                      height="96"
                      loading="lazy"
                      onError={(event) => event.currentTarget.classList.add('is-missing')}
                    />
                  </span>
                  <span className="dex-card__name">{formatName(item.name)}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  )
}
