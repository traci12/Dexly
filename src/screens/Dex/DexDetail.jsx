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
  const [formKey, setFormKey] = useState(null)
  const [gender, setGender] = useState('male')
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
  const form = data ? (data.forms.find((f) => f.key === formKey) ?? data.forms[0]) : null
  // Female can be a whole separate form (own stats + cry, e.g. Meowstic) or just a different look.
  const femaleForm = form?.female ?? null
  const hasFemaleLook = Boolean(femaleForm || form?.art.female)
  const showFemale = hasFemaleLook && gender === 'female'
  const shown = showFemale && femaleForm ? femaleForm : form
  const art = form
    ? showFemale
      ? (femaleForm?.art.male ?? form.art.female)
      : form.art.male
    : null
  const generation = list?.generations?.find((g) => g.id === data?.gen)

  const cryFor = (f, g) => (g === 'female' && f.female ? f.female.cry : f.cry)

  const chooseForm = (next) => {
    setFormKey(next.key)
    playCry(data.id, cryFor(next, gender))
  }

  const chooseGender = (next) => {
    setGender(next)
    playCry(data.id, cryFor(form, next))
  }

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
          {art ? (
            <img
              key={art}
              src={art || artworkUrl(id)}
              alt={`${data.name}${form.label && form.kind !== 'original' ? `, ${form.label} form` : ''}${showFemale ? ', female' : ''}`}
              width="240"
              height="240"
            />
          ) : (
            <span className="entry-hero__placeholder" />
          )}
        </div>

        {data && (data.forms.length > 1 || hasFemaleLook) && (
          <div className="entry-controls">
            {data.forms.length > 1 && (
              <div className="pill-row" role="group" aria-label="Form">
                {data.forms.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    className="pill"
                    aria-pressed={f.key === form.key}
                    onClick={() => chooseForm(f)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}

            {hasFemaleLook && (
              <div className="pill-row pill-row--center" role="group" aria-label="Gender">
                <button
                  type="button"
                  className="pill"
                  aria-pressed={!showFemale}
                  onClick={() => chooseGender('male')}
                >
                  ♂ Male
                </button>
                <button
                  type="button"
                  className="pill"
                  aria-pressed={showFemale}
                  onClick={() => chooseGender('female')}
                >
                  ♀ Female
                </button>
              </div>
            )}
          </div>
        )}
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

        {data && <Entry data={data} form={form} shown={shown} generation={generation} />}
      </section>
    </div>
  )
}

// `form` is the selected form; `shown` is what to display for it (its female version when
// female is selected and the female is a separate form).
function Entry({ data, form, shown, generation }) {
  // 'idle' | 'unsupported'
  const [cry, setCry] = useState('idle')
  const statTotal = shown.stats.reduce((sum, stat) => sum + stat.value, 0)
  const isAltForm = form.label && form.kind !== 'original'

  const replayCry = async () => {
    const played = await playCry(data.id, shown.cry)
    setCry(played ? 'idle' : 'unsupported')
  }

  return (
    <>
      <div className="entry-head">
        <div>
          <h1 className="entry-head__name">{data.name}</h1>
          <p className="entry-head__genus">
            {isAltForm && <span className="entry-head__form">{form.label}</span>}
            {data.genus}
          </p>
        </div>
        <button type="button" className="cry-btn" onClick={replayCry} aria-label={`Play ${data.name}'s cry`}>
          <Icon name="sound" size={18} />
          {cry === 'unsupported' ? 'No audio' : 'Cry'}
        </button>
      </div>

      <ul className="type-list" aria-label="Types">
        {shown.types.map((type) => (
          <li key={type} className="type-badge" style={typeStyle(type)}>
            {type}
          </li>
        ))}
      </ul>

      {data.flavor && <p className="entry-flavor">{data.flavor}</p>}

      <dl className="entry-facts">
        <div>
          <dt>Height</dt>
          <dd>{shown.heightM} m</dd>
        </div>
        <div>
          <dt>Weight</dt>
          <dd>{shown.weightKg} kg</dd>
        </div>
        <div>
          <dt>Generation</dt>
          <dd>{generation ? `${generation.label}${generation.region ? ` · ${generation.region}` : ''}` : '—'}</dd>
        </div>
      </dl>

      <GenderRatio rate={data.genderRate} />

      <h2 className="entry-section">Base stats</h2>
      <ul className="stat-list">
        {shown.stats.map((stat) => (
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

function GenderRatio({ rate }) {
  if (rate < 0) {
    return (
      <div className="gender">
        <span className="gender__label">Gender</span>
        <span className="gender__none">Genderless</span>
      </div>
    )
  }
  const female = (rate / 8) * 100
  const male = 100 - female
  const pct = (n) => `${Number.isInteger(n) ? n : n.toFixed(1)}%`
  return (
    <div className="gender">
      <span className="gender__label">Gender</span>
      <div className="gender__values">
        <span className="gender__male">♂ {pct(male)}</span>
        <span className="gender__female">♀ {pct(female)}</span>
      </div>
      <span
        className="gender__bar"
        role="img"
        aria-label={`${pct(male)} male, ${pct(female)} female`}
      >
        <span style={{ width: `${male}%` }} />
      </span>
    </div>
  )
}
