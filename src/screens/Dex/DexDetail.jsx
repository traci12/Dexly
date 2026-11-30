import { useEffect, useState } from 'react'

import Icon from '../../components/Icon.jsx'
import { navigate } from '../../hooks/useHashRoute.js'
import { playCry } from '../../lib/cry.js'
import { artworkUrl, formatNumber, loadPokemon, savedDexList } from '../../lib/pokeapi.js'
import { typeStyle } from '../../lib/types.js'
import './Dex.css'

const STAT_LABELS = {
  hp: 'HP',
  attack: 'Attack',
  defense: 'Defense',
  'special-attack': 'Sp. Atk',
  'special-defense': 'Sp. Def',
  speed: 'Speed',
}

const MAX_STAT = 255

export default function DexDetail({ id }) {
  const [result, setResult] = useState({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const list = savedDexList()
  const total = list?.items.length ?? 1025

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    loadPokemon(id, { signal: controller.signal })
      .then((data) => setResult({ status: 'ready', data }))
      .catch((error) => {
        if (error.name !== 'AbortError') setResult({ status: 'error', message: error.message })
      })
    return () => controller.abort()
  }, [id, attempt])

  const go = (nextId) => {
    playCry(nextId)
    navigate(`/dex/${nextId}`)
  }

  const retry = () => {
    setResult({ status: 'loading' })
    setAttempt((n) => n + 1)
  }

  const data = result.status === 'ready' ? result.data : null
  const generation = list?.generations?.find((g) => g.id === data?.gen)

  return (
    <div className="app entry-page">
      <header className="entry-hero">
        <div className="entry-hero__bar">
          <a className="icon-btn" href="#/dex" aria-label="Back to list">
            <Icon name="back" />
          </a>
          <span className="entry-hero__num">{formatNumber(id)}</span>
          <div className="entry-hero__nav">
            <button
              type="button"
              className="icon-btn"
              disabled={id <= 1}
              onClick={() => go(id - 1)}
              aria-label="Previous Pokémon"
            >
              <Icon name="prev" />
            </button>
            <button
              type="button"
              className="icon-btn"
              disabled={id >= total}
              onClick={() => go(id + 1)}
              aria-label="Next Pokémon"
            >
              <Icon name="next" />
            </button>
          </div>
        </div>

        <div className="entry-hero__art">
          <span className="entry-hero__disc" aria-hidden="true" />
          {data ? (
            <img src={data.artwork || artworkUrl(id)} alt={data.name} width="240" height="240" />
          ) : (
            <span className="entry-hero__placeholder" />
          )}
        </div>
      </header>

      <section className="entry-sheet">
        {result.status === 'loading' && <p className="dex-message">Loading…</p>}

        {result.status === 'error' && (
          <div className="dex-message">
            <p className="dex-message__title">Couldn’t load {formatNumber(id)}</p>
            <p>{result.message}</p>
            <button type="button" className="dex-message__retry" onClick={retry}>
              Try again
            </button>
          </div>
        )}

        {data && <Entry data={data} generation={generation} />}
      </section>
    </div>
  )
}

function Entry({ data, generation }) {
  // 'idle' | 'unsupported'
  const [cry, setCry] = useState('idle')
  const statTotal = data.stats.reduce((sum, stat) => sum + stat.value, 0)

  const replayCry = async () => {
    const played = await playCry(data.id, data.cry)
    setCry(played ? 'idle' : 'unsupported')
  }

  return (
    <>
      <div className="entry-head">
        <div>
          <h1 className="entry-head__name">{data.name}</h1>
          {data.genus && <p className="entry-head__genus">{data.genus}</p>}
        </div>
        <button type="button" className="cry-btn" onClick={replayCry} aria-label={`Play ${data.name}'s cry`}>
          <Icon name="sound" size={18} />
          {cry === 'unsupported' ? 'No audio' : 'Cry'}
        </button>
      </div>

      <ul className="type-list" aria-label="Types">
        {data.types.map((type) => (
          <li key={type} className="type-badge" style={typeStyle(type)}>
            {type}
          </li>
        ))}
      </ul>

      {data.flavor && <p className="entry-flavor">{data.flavor}</p>}

      <dl className="entry-facts">
        <div>
          <dt>Height</dt>
          <dd>{data.heightM} m</dd>
        </div>
        <div>
          <dt>Weight</dt>
          <dd>{data.weightKg} kg</dd>
        </div>
        <div>
          <dt>Generation</dt>
          <dd>{generation ? `${generation.label}${generation.region ? ` · ${generation.region}` : ''}` : '—'}</dd>
        </div>
      </dl>

      <h2 className="entry-section">Base stats</h2>
      <ul className="stat-list">
        {data.stats.map((stat) => (
          <li key={stat.name}>
            <span className="stat-list__name">{STAT_LABELS[stat.name] ?? stat.name}</span>
            <span className="stat-list__value">{stat.value}</span>
            <span className="stat-list__bar" aria-hidden="true">
              <span
                className={stat.value >= 100 ? 'is-high' : ''}
                style={{ width: `${Math.min(100, (stat.value / MAX_STAT) * 100)}%` }}
              />
            </span>
          </li>
        ))}
        <li className="stat-list__total">
          <span className="stat-list__name">Total</span>
          <span className="stat-list__value">{statTotal}</span>
          <span />
        </li>
      </ul>

      <p className="entry-source">
        <span className="entry-source__dot" aria-hidden="true" />
        {data.source === 'cache' ? 'Saved on this device' : 'Downloaded from PokéAPI and saved'}
      </p>
    </>
  )
}
