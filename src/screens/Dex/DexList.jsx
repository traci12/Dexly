import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

import Button from '../../components/Button.jsx'
import Device from '../../components/Device.jsx'
import { navigate } from '../../hooks/useHashRoute.js'
import { playCry } from '../../lib/cry.js'
import { formatName, formatNumber, loadDexList, spriteUrl } from '../../lib/pokeapi.js'
import './Dex.css'

// Kept between visits so coming back from an entry restores the search and scroll position.
const memory = { query: '', scrollTop: 0 }

function matches(item, query) {
  if (/^\d+$/.test(query)) return String(item.id).startsWith(String(Number(query)))
  return item.name.includes(query.replace(/\s+/g, '-'))
}

export default function DexList() {
  const [result, setResult] = useState({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [query, setQuery] = useState(memory.query)
  const listRef = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    loadDexList({ signal: controller.signal })
      .then((data) => setResult({ status: 'ready', ...data }))
      .catch((error) => {
        if (error.name !== 'AbortError') setResult({ status: 'error', message: error.message })
      })
    return () => controller.abort()
  }, [attempt])

  useLayoutEffect(() => {
    if (result.status === 'ready' && listRef.current) listRef.current.scrollTop = memory.scrollTop
  }, [result.status])

  const visible = useMemo(() => {
    if (result.status !== 'ready') return []
    const q = query.trim().toLowerCase().replace(/^#/, '')
    return q ? result.items.filter((item) => matches(item, q)) : result.items
  }, [result, query])

  const retry = () => {
    setResult({ status: 'loading' })
    setAttempt((n) => n + 1)
  }

  return (
    <Device
      fit
      actions={
        <Button variant="secondary" onClick={() => navigate('/')}>
          Home
        </Button>
      }
    >
      <div className="dex">
        <header className="dex__header">
          <h1 className="dex__title">DEXLY INDEX</h1>
          <p className="dex__status" role="status">
            {result.status === 'ready' &&
              `${result.items.length} ENTRIES · ${result.source === 'cache' ? 'SAVED ON DEVICE' : 'DOWNLOADED + SAVED'}`}
            {result.status === 'loading' && 'CONTACTING POKÉAPI...'}
            {result.status === 'error' && 'CONNECTION FAILED'}
          </p>
        </header>

        <label className="dex__search">
          <span aria-hidden="true">&gt;</span>
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              memory.query = event.target.value
              memory.scrollTop = 0
              if (listRef.current) listRef.current.scrollTop = 0
            }}
            placeholder="SEARCH NAME OR #"
            aria-label="Search by name or number"
            autoComplete="off"
            spellCheck="false"
          />
        </label>

        {result.status === 'loading' && (
          <p className="dex__message">
            LOADING DATA<span className="lcd__cursor">_</span>
          </p>
        )}

        {result.status === 'error' && (
          <div className="dex__message">
            <p>COULD NOT REACH POKÉAPI.</p>
            <p className="dex__detail">{result.message}</p>
            <button type="button" className="dex__retry" onClick={retry}>
              [ RETRY ]
            </button>
          </div>
        )}

        {result.status === 'ready' && (
          <ul
            className="dex__list"
            ref={listRef}
            onScroll={(event) => {
              memory.scrollTop = event.currentTarget.scrollTop
            }}
          >
            {visible.map((item) => (
              <li key={item.id}>
                <a className="dex__item" href={`#/dex/${item.id}`} onClick={() => playCry(item.id)}>
                  <img
                    className="dex__sprite"
                    src={spriteUrl(item.id)}
                    alt=""
                    width="48"
                    height="48"
                    loading="lazy"
                    onError={(event) => event.currentTarget.classList.add('is-missing')}
                  />
                  <span className="dex__num">{formatNumber(item.id)}</span>
                  <span className="dex__name">{formatName(item.name)}</span>
                </a>
              </li>
            ))}
            {visible.length === 0 && <li className="dex__empty">NO MATCH FOUND</li>}
          </ul>
        )}
      </div>
    </Device>
  )
}
