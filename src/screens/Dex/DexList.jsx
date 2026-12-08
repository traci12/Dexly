import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

import rotomPhone from '../../assets/icons/rotom-phone.webp'
import AppTabBar from '../../components/AppTabBar.jsx'
import CardArt from '../../components/CardArt.jsx'
import DexlyLogo from '../../components/DexlyLogo.jsx'
import DexMark from '../../components/DexMark.jsx'
import useDexProgress from '../../hooks/useDexProgress.js'
import { dexStatus } from '../../lib/dexProgress.js'
import Icon from '../../components/Icon.jsx'
import RotomLoader from '../../components/RotomLoader.jsx'
import { queueCry } from '../../lib/cry.js'
import { sfxHover } from '../../lib/sfx.js'
import { loadHeights, savedHeights } from '../../lib/heights.js'
import { formatName, formatNumber, loadDexList } from '../../lib/pokeapi.js'
import { breatheOffset, breatheSeconds } from '../../lib/size.js'
import { loadDexStats, savedDexStats } from '../../lib/dexStats.js'
import { typeStyle } from '../../lib/types.js'
import RegionIcon from '../../components/RegionIcon.jsx'
import FilterSheet from './FilterSheet.jsx'
import { SORTS, statValue } from './sorts.js'
import './Dex.css'

// Kept between visits so coming back from an entry restores the filters and scroll position.
const memory = { query: '', gen: null, type: null, sort: 'number', dex: null, scrollY: 0, limit: 0, opened: false }

// The Pokédex filter (tap to cycle): everything, caught, seen but not caught, not seen yet
const DEX_FILTERS = [
  [null, 'All'],
  ['caught', 'Caught'],
  ['seen', 'Seen'],
  ['unseen', 'Not seen'],
]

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
  const [type, setType] = useState(memory.type)
  const [sortKey, setSortKey] = useState(memory.sort)
  const [dexFilter, setDexFilter] = useState(memory.dex)
  const progress = useDexProgress()
  const [sheet, setSheet] = useState(false) // type / sort sheet open
  const [limit, setLimit] = useState(Math.max(BATCH, memory.limit))
  const sentinel = useRef(null)
  // The first time this visit: the app "opens" like launching an app on the phone.
  const [opening] = useState(() => !memory.opened)
  useEffect(() => {
    memory.opened = true
  }, [])
  // Every species' types and base stats (for the type filter, the stat sort and type badges).
  const [dexStats, setDexStats] = useState(savedDexStats)
  useEffect(() => {
    let alive = true
    loadDexStats()
      .then((data) => alive && setDexStats(data))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])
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
    const sort = SORTS.find((o) => o.key === sortKey) ?? SORTS[0]
    const list = result.items.filter(
      (item) =>
        (gen === null || item.gen === gen) &&
        (!q || matches(item, q)) &&
        (type === null || dexStats?.types[item.id]?.includes(type)) &&
        (dexFilter === null ||
          (dexFilter === 'unseen' ? !dexStatus(progress, item.id) : dexStatus(progress, item.id) === dexFilter)),
    )
    if (sort.key === 'name') return list.sort((a, b) => a.name.localeCompare(b.name))
    if (sort.key !== 'number' && dexStats) {
      const value = (item) => statValue(sort, dexStats.stats[item.id]) ?? -1
      return list.sort((a, b) => value(b) - value(a) || a.id - b.id)
    }
    return list
  }, [result, query, gen, type, sortKey, dexStats, dexFilter, progress])
  const sort = SORTS.find((o) => o.key === sortKey) ?? SORTS[0]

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

  const chooseType = (next) => {
    setType(next)
    memory.type = next
    resetScroll()
  }

  const chooseSort = (next) => {
    setSortKey(next)
    memory.sort = next
    resetScroll()
  }

  const retry = () => {
    setResult({ status: 'loading' })
    setAttempt((n) => n + 1)
  }

  const activeGen = result.generations?.find((g) => g.id === gen)
  // how many Pokémon each region (generation) has, for its badge
  const genCounts = {}
  for (const item of result.items ?? []) genCounts[item.gen] = (genCounts[item.gen] ?? 0) + 1

  return (
    <div className={`app dex-app${opening ? ' is-opening' : ''}`}>
      {/* App bar: like an app running on the Rotom Phone */}
      <header className="app-bar">
        <div className="app-bar__row">
          <a className="app-bar__home" href="#/" aria-label="Home">
            <Icon name="back" size={20} />
            Home
          </a>
          <DexlyLogo size="sm" />
          <span className="app-bar__icon" aria-hidden="true">
            <img src={rotomPhone} alt="" width="26" height="26" draggable="false" />
          </span>
        </div>
        <div className="app-bar__title">
          <h1>Pokédex</h1>
          {result.status === 'ready' && <span className="app-bar__count">{visible.length}</span>}
        </div>
        <p className="app-bar__meta" role="status">
          {result.status === 'ready' &&
            (activeGen ? `Generation ${activeGen.label}${activeGen.region ? ` · ${activeGen.region}` : ''}` : 'All generations')}
          {result.status === 'loading' && 'Loading from PokéAPI…'}
          {result.status === 'error' && 'Connection failed'}
        </p>
        {result.status === 'ready' && (
          <p className="app-bar__progress">
            <DexMark status="caught" label={false} /> Caught <b>{progress.caught.length}</b>
            <DexMark status="seen" label={false} /> Seen <b>{progress.seen.length}</b>
          </p>
        )}
      </header>

      {/* Search and filters stay under the status bar while you scroll */}
      <div className="app-toolbar">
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
          <div className="gen-filter" role="group" aria-label="Filter by region">
            <button type="button" className="gen-chip" aria-pressed={gen === null} onClick={() => chooseGen(null)}>
              <RegionIcon region="all" size={44} />
              <span className="gen-chip__name">All</span>
              <span className="gen-chip__region">{result.items.length}</span>
            </button>
            {result.generations.map((g) => (
              <button
                key={g.id}
                type="button"
                className="gen-chip"
                aria-pressed={gen === g.id}
                onClick={() => chooseGen(g.id)}
                title={`Generation ${g.label}${g.region ? ` · ${g.region}` : ''}`}
              >
                <RegionIcon region={g.region?.toLowerCase()} size={44} />
                <span className="gen-chip__name">{g.region ?? `Gen ${g.label}`}</span>
                <span className="gen-chip__region">{genCounts[g.id] ?? 0}</span>
              </button>
            ))}
          </div>
        )}

        {/* Type filter and sort (open the sheet) */}
        {result.status === 'ready' && (
          <div className="list-options">
            <button
              type="button"
              className={`list-option${type ? ' is-set' : ''}`}
              onClick={() => setSheet(true)}
              disabled={!dexStats}
            >
              {type ? (
                <span className="list-option__dot" style={typeStyle(type)} aria-hidden="true" />
              ) : null}
              {type ? <span className="list-option__type">{type}</span> : 'All types'}
              <span aria-hidden="true">▾</span>
            </button>
            <button
              type="button"
              className={`list-option${sort.key !== 'number' ? ' is-set' : ''}`}
              onClick={() => setSheet(true)}
              disabled={!dexStats}
            >
              Sort: {sort.label}
              <span aria-hidden="true">▾</span>
            </button>
            <button
              type="button"
              className={`list-option${dexFilter ? ' is-set' : ''}`}
              onClick={() => {
                const at = DEX_FILTERS.findIndex(([key]) => key === dexFilter)
                const next = DEX_FILTERS[(at + 1) % DEX_FILTERS.length][0]
                setDexFilter(next)
                memory.dex = next
                resetScroll()
              }}
              aria-label="Pokédex filter: tap to change"
            >
              {dexFilter && dexFilter !== 'unseen' && <DexMark status={dexFilter} label={false} />}
              {DEX_FILTERS.find(([key]) => key === dexFilter)[1]}
            </button>
            {!dexStats && <span className="list-options__wait">Loading types…</span>}
          </div>
        )}
      </div>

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
          <p className="dex-message">
            {query.trim()
              ? `No Pokémon match “${query}”.`
              : dexFilter === 'caught'
                ? 'None caught here yet: catch wild Pokémon in the PC’s Adventure!'
                : dexFilter === 'seen'
                  ? 'None seen here yet: scan for wild Pokémon in the PC’s Adventure!'
                  : 'You’ve seen every Pokémon here!'}
          </p>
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
                  <span className="dex-card__num">
                    {formatNumber(item.id)}
                    <DexMark status={dexStatus(progress, item.id)} />
                  </span>
                  {sort.short && dexStats?.stats[item.id] && (
                    <span className="dex-card__stat">
                      {sort.short} <b>{statValue(sort, dexStats.stats[item.id])}</b>
                    </span>
                  )}
                  <span className="dex-card__art" style={breatheStyle(item.id, heights)}>
                    <CardArt id={item.id} />
                  </span>
                  <span className="dex-card__name">{formatName(item.name)}</span>
                  {dexStats?.types[item.id] && (
                    <span className="dex-card__types">
                      {dexStats.types[item.id].map((t) => (
                        <span key={t} className="dex-card__type" style={typeStyle(t)}>
                          {t}
                        </span>
                      ))}
                    </span>
                  )}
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

      <AppTabBar active="dex" />

      {sheet && (
        <FilterSheet
          type={type}
          sortKey={sortKey}
          onType={chooseType}
          onSort={chooseSort}
          onClose={() => setSheet(false)}
        />
      )}

    </div>
  )
}
