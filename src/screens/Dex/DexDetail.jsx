import { useEffect, useState } from 'react'

import Button from '../../components/Button.jsx'
import Device from '../../components/Device.jsx'
import { navigate } from '../../hooks/useHashRoute.js'
import { playCry } from '../../lib/cry.js'
import { formatNumber, loadPokemon, savedDexCount, spriteUrl } from '../../lib/pokeapi.js'
import './Dex.css'

const STAT_LABELS = {
  hp: 'HP',
  attack: 'ATK',
  defense: 'DEF',
  'special-attack': 'SP.ATK',
  'special-defense': 'SP.DEF',
  speed: 'SPD',
}

const MAX_STAT = 255

export default function DexDetail({ id }) {
  const [result, setResult] = useState({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const total = savedDexCount() ?? 1025

  useEffect(() => {
    const controller = new AbortController()
    loadPokemon(id, { signal: controller.signal })
      .then((data) => setResult({ status: 'ready', data }))
      .catch((error) => {
        if (error.name !== 'AbortError') setResult({ status: 'error', message: error.message })
      })
    return () => controller.abort()
  }, [id, attempt])

  const retry = () => {
    setResult({ status: 'loading' })
    setAttempt((n) => n + 1)
  }

  const actions = (
    <div className="dex-nav">
      <Button
        variant="secondary"
        disabled={id <= 1}
        onClick={() => {
          playCry(id - 1)
          navigate(`/dex/${id - 1}`)
        }}
        aria-label="Previous entry"
      >
        ◀
      </Button>
      <Button variant="secondary" onClick={() => navigate('/dex')}>
        List
      </Button>
      <Button
        variant="secondary"
        disabled={id >= total}
        onClick={() => {
          playCry(id + 1)
          navigate(`/dex/${id + 1}`)
        }}
        aria-label="Next entry"
      >
        ▶
      </Button>
    </div>
  )

  return (
    <Device fit actions={actions}>
      {result.status === 'loading' && (
        <p className="dex__message">
          {formatNumber(id)} LOADING<span className="lcd__cursor">_</span>
        </p>
      )}

      {result.status === 'error' && (
        <div className="dex__message">
          <p>COULD NOT LOAD {formatNumber(id)}.</p>
          <p className="dex__detail">{result.message}</p>
          <button type="button" className="dex__retry" onClick={retry}>
            [ RETRY ]
          </button>
        </div>
      )}

      {result.status === 'ready' && <Entry data={result.data} />}
    </Device>
  )
}

function Entry({ data }) {
  // 'idle' | 'playing' | 'unsupported'
  const [cry, setCry] = useState('idle')

  const replayCry = async () => {
    setCry('playing')
    const played = await playCry(data.id, data.cry)
    setCry(played ? 'idle' : 'unsupported')
  }

  return (
    <article className="entry">
      <div className="entry__top">
        <img
          className="entry__sprite"
          src={data.sprite || spriteUrl(data.id)}
          alt={data.name}
          width="128"
          height="128"
        />
        <div className="entry__heading">
          <p className="entry__num">{formatNumber(data.id)}</p>
          <h1 className="entry__name">{data.name}</h1>
          {data.genus && <p className="entry__genus">{data.genus}</p>}
          <ul className="entry__types" aria-label="Types">
            {data.types.map((type) => (
              <li key={type}>{type.toUpperCase()}</li>
            ))}
          </ul>
          <button
            type="button"
            className={`entry__cry${cry === 'playing' ? ' is-playing' : ''}`}
            onClick={replayCry}
            aria-label={`Play ${data.name}'s cry`}
          >
            {cry === 'unsupported' ? '♪ NO AUDIO' : '♪ CRY'}
          </button>
        </div>
      </div>

      {data.flavor && <p className="entry__flavor">{data.flavor}</p>}

      <dl className="entry__facts">
        <div>
          <dt>HEIGHT</dt>
          <dd>{data.heightM} m</dd>
        </div>
        <div>
          <dt>WEIGHT</dt>
          <dd>{data.weightKg} kg</dd>
        </div>
      </dl>

      <ul className="entry__stats" aria-label="Base stats">
        {data.stats.map((stat) => (
          <li key={stat.name}>
            <span className="entry__stat-name">{STAT_LABELS[stat.name] ?? stat.name.toUpperCase()}</span>
            <span className="entry__stat-value">{stat.value}</span>
            <span className="entry__bar" aria-hidden="true">
              <span style={{ width: `${Math.min(100, (stat.value / MAX_STAT) * 100)}%` }} />
            </span>
          </li>
        ))}
      </ul>

      <p className="entry__source">
        ● {data.source === 'cache' ? 'SAVED ON DEVICE' : 'DOWNLOADED + SAVED'}
      </p>
    </article>
  )
}
