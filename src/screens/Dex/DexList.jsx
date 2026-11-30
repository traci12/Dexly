import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

import rotomPhone from '../../assets/icons/rotom-phone.webp'
import CardArt from '../../components/CardArt.jsx'
import DexlyLogo from '../../components/DexlyLogo.jsx'
import Icon from '../../components/Icon.jsx'
import RotomLoader from '../../components/RotomLoader.jsx'
import { queueCry } from '../../lib/cry.js'
import { sfxHover } from '../../lib/sfx.js'
import { loadHeights, savedHeights } from '../../lib/heights.js'
import { formatName, formatNumber, loadDexList } from '../../lib/pokeapi.js'
import { breatheOffset, breatheSeconds } from '../../lib/size.js'
import './Dex.css'

// Kept between visits so coming back from an entry restores the filters and scroll position.
const memory = { query: '', gen: null, scrollY: 0, limit: 0 }

// Cards are drawn in batches as you scroll, instead of all 1025 at once.
const BATCH = 60
const SKELETON_CARDS = 12

function matches(item, query) {
  if (/^\d+$/.test(query)) return String(item.id).startsWith(String(Number(query)))
  return item.name.includes(query.replace(/\s+/g, '-'))
}

// Each card breathes at its own pace (see .dex-card__art in Dex.css).
function breatheStyle(id, heights) {
  const heightM = heights?.[id] ? heights[id] / 10 : null
  const seconds = breatheSeconds(heightM, id)
  return { '--breathe-dur': `${seconds}s`, '--breathe-delay': `${breatheOffset(id, seconds)}s` }
}

export default function DexList() {
  const [result, setResult] = useState({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [query, setQuery] = useState(memory.query)
  const [gen, setGen] = useState(memory.gen)
  const [limit, setLimit] = useState(Math.max(BATCH, memory.limit))
  const sentinel = useRef(null)
  // Heights set each card's breathing speed (bigger = slower). Until they arrive, speeds vary by id.
  const [heights, setHeights] = useState(savedHeights)

  useEffect(() => {
    let alive = true
    loadHeights()
      .then((dm) => alive && setHeights(dm))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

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

  // Draw the next batch when the bottom of the list comes near.
  useEffect(() => {
    const target = sentinel.current
    if (!target) return undefined
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setLimit((n) => {
            memory.limit = n + BATCH
            return n + BATCH
          })
        }
      },
      { rootMargin: '1200px 0px' },
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [result.status, visible.length, limit])

  const resetScroll = () => {
    memory.scrollY = 0
    memory.limit = BATCH
    setLimit(BATCH)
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
          <span className="dex-header__logo" aria-hidden="true">
            <img src={rotomPhone} alt="" width="30" height="30" draggable="false" />
          </span>
          <div className="dex-header__titles">
            <DexlyLogo size="md" heading />
            <p className="dex-header__meta" role="status">
              {result.status === 'ready' &&
                `${visible.length} Pokémon${activeGen ? ` · ${activeGen.region || `Gen ${activeGen.label}`}` : ''}`}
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
        {result.status === 'loading' && (
          <ul className="dex-grid" aria-busy="true" aria-label="Loading Pokémon">
            {Array.from({ length: SKELETON_CARDS }, (_, i) => (
              <li key={i}>
                <div className="dex-card dex-card--skeleton" aria-hidden="true">
                  <span className="skeleton skeleton--num" />
                  <span className="skeleton skeleton--circle" />
                  <span className="skeleton skeleton--name" />
                </div>
              </li>
            ))}
          </ul>
        )}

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
            {visible.slice(0, limit).map((item) => (
              <li key={item.id}>
                {/* The cry plays on the detail page once its data and picture have loaded. */}
                <a
                  className="dex-card"
                  href={`#/dex/${item.id}`}
                  onClick={() => queueCry(item.id)}
                  // a soft blip as the pointer moves over cards (mouse / pen, not touch)
                  onPointerEnter={(event) => event.pointerType !== 'touch' && sfxHover(item.id)}
                >
                  <span className="dex-card__num">{formatNumber(item.id)}</span>
                  <span className="dex-card__art" style={breatheStyle(item.id, heights)}>
                    <CardArt id={item.id} />
                  </span>
                  <span className="dex-card__name">{formatName(item.name)}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
        {result.status === 'ready' && visible.length > limit && (
          <div ref={sentinel} className="dex-more" aria-hidden="true">
            <RotomLoader size={34} />
          </div>
        )}
      </main>
    </div>
  )
}
