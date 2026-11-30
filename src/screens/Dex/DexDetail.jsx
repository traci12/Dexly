import { useEffect, useState } from 'react'

import Icon from '../../components/Icon.jsx'
import { navigate } from '../../hooks/useHashRoute.js'
import { playCry } from '../../lib/cry.js'
import { formatNumber, loadPokemon, savedDexList } from '../../lib/pokeapi.js'
import { typeStyle } from '../../lib/types.js'
import Evolution from './Evolution.jsx'
import Moves from './Moves.jsx'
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
const TABS = [
  { id: 'about', label: 'About' },
  { id: 'evolution', label: 'Evolution' },
  { id: 'moves', label: 'Moves' },
]

// Remembered while browsing so ◀ / ▶ keep you on the same tab.
const memory = { tab: 'about' }

export default function DexDetail({ id }) {
  const [result, setResult] = useState({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [formKey, setFormKey] = useState(null)
  const [styleKey, setStyleKey] = useState(null)
  const [gender, setGender] = useState('male')
  const [tab, setTab] = useState(memory.tab)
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
  const styles = shown?.styles ?? []
  const style = styles.find((s) => s.key === styleKey && !s.isDefault) ?? null
  const types = style?.types ?? shown?.types ?? []

  const art = !form
    ? null
    : style
      ? style.art
      : [showFemale ? (femaleForm?.art.male ?? form.art.female) : form.art.male]
  const generation = list?.generations?.find((g) => g.id === data?.gen)

  const cryFor = (f, g) => (g === 'female' && f.female ? f.female.cry : f.cry)

  const chooseForm = (next) => {
    setFormKey(next.key)
    setStyleKey(null)
    playCry(data.id, cryFor(next, gender))
  }

  const chooseGender = (next) => {
    setGender(next)
    setStyleKey(null)
    playCry(data.id, cryFor(form, next))
  }

  const chooseTab = (next) => {
    setTab(next)
    memory.tab = next
  }

  const altLabel = [
    data?.name,
    form?.label && form.kind !== 'original' ? `${form.label} form` : '',
    style ? style.label : '',
    showFemale ? 'female' : '',
  ]
    .filter(Boolean)
    .join(', ')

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
            <Art key={art.join('|')} candidates={art} alt={altLabel} isStyle={Boolean(style)} />
          ) : (
            <span className="entry-hero__placeholder" />
          )}
        </div>

        {data && (data.forms.length > 1 || hasFemaleLook || styles.length > 1) && (
          <div className="entry-controls">
            {data.forms.length > 1 && (
              <PillRow label="Form">
                {data.forms.map((f) => (
                  <Pill key={f.key} pressed={f.key === form.key} onClick={() => chooseForm(f)}>
                    {f.label}
                  </Pill>
                ))}
              </PillRow>
            )}

            {styles.length > 1 && (
              <PillRow label="Style">
                {styles.map((s) => (
                  <Pill
                    key={s.key}
                    pressed={style ? s.key === style.key : s.isDefault}
                    onClick={() => setStyleKey(s.key)}
                  >
                    {s.label}
                  </Pill>
                ))}
              </PillRow>
            )}

            {hasFemaleLook && (
              <PillRow label="Gender" center>
                <Pill pressed={!showFemale} onClick={() => chooseGender('male')}>
                  ♂ Male
                </Pill>
                <Pill pressed={showFemale} onClick={() => chooseGender('female')}>
                  ♀ Female
                </Pill>
              </PillRow>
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

        {data && (
          <>
            <EntryHead data={data} form={form} shown={shown} style={style} types={types} />

            <div className="tabs" role="tablist" aria-label="Details">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  id={`tab-${t.id}`}
                  aria-selected={tab === t.id}
                  aria-controls={`panel-${t.id}`}
                  className="tabs__tab"
                  onClick={() => chooseTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="tab-panel">
              {tab === 'about' && <About data={data} shown={shown} generation={generation} />}
              {tab === 'evolution' && <Evolution chainUrl={data.evolutionChain} currentId={data.id} />}
              {tab === 'moves' && <Moves key={shown.key} form={shown} />}
            </div>
          </>
        )}
      </section>
    </div>
  )
}

function PillRow({ label, center = false, children }) {
  return (
    <div className={`pill-row${center ? ' pill-row--center' : ''}`} role="group" aria-label={label}>
      {children}
    </div>
  )
}

function Pill({ pressed, onClick, children }) {
  return (
    <button type="button" className="pill" aria-pressed={pressed} onClick={onClick}>
      {children}
    </button>
  )
}

// Tries each image URL in turn (form art, HOME render, small sprite…) until one loads.
function Art({ candidates, alt, isStyle }) {
  const [index, setIndex] = useState(0)
  const usedFallback = isStyle && candidates.length > 1 && index === candidates.length - 1
  return (
    <>
      <img
        src={candidates[index]}
        alt={alt}
        width="240"
        height="240"
        onError={() => setIndex((i) => Math.min(i + 1, candidates.length - 1))}
      />
      {usedFallback && <p className="entry-hero__note">No picture for this style in PokéAPI</p>}
    </>
  )
}

function EntryHead({ data, form, shown, style, types }) {
  // 'idle' | 'unsupported'
  const [cry, setCry] = useState('idle')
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
            {style && <span className="entry-head__form">{style.label}</span>}
            {data.genus}
          </p>
        </div>
        <button type="button" className="cry-btn" onClick={replayCry} aria-label={`Play ${data.name}'s cry`}>
          <Icon name="sound" size={18} />
          {cry === 'unsupported' ? 'No audio' : 'Cry'}
        </button>
      </div>

      <ul className="type-list" aria-label="Types">
        {types.map((type) => (
          <li key={type} className="type-badge" style={typeStyle(type)}>
            {type}
          </li>
        ))}
      </ul>
    </>
  )
}

function About({ data, shown, generation }) {
  const statTotal = shown.stats.reduce((sum, stat) => sum + stat.value, 0)
  return (
    <>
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
      <span className="gender__bar" role="img" aria-label={`${pct(male)} male, ${pct(female)} female`}>
        <span style={{ width: `${male}%` }} />
      </span>
    </div>
  )
}
