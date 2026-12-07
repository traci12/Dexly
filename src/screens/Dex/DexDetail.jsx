import { useCallback, useEffect, useRef, useState } from 'react'

import gigantamaxIcon from '../../assets/icons/gigantamax.webp'
import megaIcon from '../../assets/icons/mega.webp'
import shinyIcon from '../../assets/icons/shiny.webp'
import MovingGrid from '../../components/MovingGrid.jsx'
import DexlyLogo from '../../components/DexlyLogo.jsx'
import DexMark from '../../components/DexMark.jsx'
import useDexProgress from '../../hooks/useDexProgress.js'
import { dexStatus } from '../../lib/dexProgress.js'
import Icon from '../../components/Icon.jsx'
import RotomLoader from '../../components/RotomLoader.jsx'
import { goBack, replaceRoute } from '../../hooks/useHashRoute.js'
import useTeam from '../../hooks/useTeam.js'
import useBox from '../../hooks/useBox.js'
import usePartner from '../../hooks/usePartner.js'
import { savedDexStats } from '../../lib/dexStats.js'
import { clearQueuedCry, peekQueuedCry, playCry, preloadCry, queueCry } from '../../lib/cry.js'
import {
  artworkUrl,
  formatNumber,
  imageVariants,
  loadPokemon,
  prefetchEvolution,
  prefetchPokemon,
  HISUI_GEN,
  HISUI_SPECIES,
  savedDexList,
} from '../../lib/pokeapi.js'
import { readPref, writePref } from '../../lib/prefs.js'
import { breatheSeconds, sizeScale } from '../../lib/size.js'
import { addToTeam, ownedMember, removeFromTeam, TEAM_MAX } from '../../lib/team.js'
import { typeStyle } from '../../lib/types.js'
import Abilities from './Abilities.jsx'
import Evolution from './Evolution.jsx'
import Matchups from './Matchups.jsx'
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
  { id: 'matchups', label: 'Matchups' },
  { id: 'evolution', label: 'Evolution' },
  { id: 'moves', label: 'Moves' },
]

// Remembered while browsing so ◀ / ▶ keep you on the same tab.
const memory = { tab: 'about' }

export default function DexDetail({ id, initialForm = null }) {
  const [result, setResult] = useState({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  // Opened from an evolution chart link like #/dex/59/arcanine-hisui → start on that form.
  const [formKey, setFormKey] = useState(initialForm)
  // The link may name a style (burmy-sandy) or a female form (basculegion-female) instead.
  const [styleKey, setStyleKey] = useState(initialForm)
  const [gender, setGender] = useState(initialForm?.endsWith('-female') ? 'female' : 'male')
  // 'base' or a special form group shown via the top-right toggles: 'mega' | 'gmax'
  const [mode, setMode] = useState('base')
  const [specialKey, setSpecialKey] = useState(null)
  const [tab, setTab] = useState(memory.tab)
  // Animated sprites on/off — remembered across Pokémon and visits.
  const [animated, setAnimated] = useState(() => readPref('animated', false))
  // Shiny colours on/off — also remembered.
  const [shiny, setShiny] = useState(() => readPref('shiny', false))
  // A cry waiting to play: it starts only once the data and the selected picture have loaded.
  // Opening a Pokémon from the list / ◀ ▶ / evolution chart queues one for this page.
  // { url, n }: the latest cry asked for; `n` counts requests so each one plays once.
  const [cryRequest, setCryRequest] = useState(() => {
    const url = peekQueuedCry(id)
    return url ? { url, n: 1 } : null
  })
  const playedRequest = useRef(0)
  // Pictures (by their image list) that have finished loading.
  const [loadedArt, setLoadedArt] = useState(() => new Set())
  const list = savedDexList()
  const total = list?.items.length ?? 1025

  useEffect(() => {
    window.scrollTo(0, 0)
    clearQueuedCry()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    loadPokemon(id, {
      signal: controller.signal,
      // Show the basics as soon as they arrive; other forms fill in after.
      onPartial: (data) => setResult({ status: 'ready', data }),
    })
      .then((data) => setResult({ status: 'ready', data }))
      .catch((error) => {
        if (error.name !== 'AbortError') setResult({ status: 'error', message: error.message })
      })
    return () => controller.abort()
  }, [id, attempt])

  // When idle, fetch what's likely next: the neighbours (data + picture) and the evolution chart.
  const complete = result.status === 'ready' && !result.data.partial
  const chainUrl = result.data?.evolutionChain
  useEffect(() => {
    if (!complete) return undefined
    const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 600))
    const cancel = window.cancelIdleCallback ?? clearTimeout
    const handle = idle(() => {
      prefetchEvolution(chainUrl)
      for (const next of [id + 1, id - 1]) {
        if (next < 1 || next > total) continue
        prefetchPokemon(next)
        new Image().src = artworkUrl(next)
      }
    })
    return () => cancel(handle)
  }, [complete, chainUrl, id, total])

  // ◀ / ▶: flip to the neighbour without adding history, so Back still leaves the Pokédex page.
  const go = (nextId) => {
    queueCry(nextId)
    replaceRoute(`/dex/${nextId}`)
  }

  // Ask for a cry; it plays as soon as the picture on screen is ready (often immediately).
  const requestCry = (url) => {
    preloadCry(url).catch(() => {})
    setCryRequest((prev) => ({ url, n: (prev?.n ?? 0) + 1 }))
  }

  const markLoaded = useCallback((signature) => {
    setLoadedArt((prev) => (prev.has(signature) ? prev : new Set(prev).add(signature)))
  }, [])

  const retry = () => {
    setResult({ status: 'loading' })
    setAttempt((n) => n + 1)
  }

  const data = result.status === 'ready' ? result.data : null
  const forms = data?.forms ?? []
  const baseForms = forms.filter((f) => f.kind !== 'mega' && f.kind !== 'gmax')
  const megaForms = forms.filter((f) => f.kind === 'mega')
  const gmaxForms = forms.filter((f) => f.kind === 'gmax')
  const specialForms = mode === 'mega' ? megaForms : mode === 'gmax' ? gmaxForms : []
  const inSpecial = specialForms.length > 0

  // The selected form: a Mega/Gigantamax one while that toggle is on, otherwise a base form.
  const form = inSpecial
    ? (specialForms.find((f) => f.key === specialKey) ?? specialForms[0])
    : data
      ? (baseForms.find((f) => f.key === formKey) ?? baseForms[0])
      : null

  // Gender pair: only when the species has real gender differences and PokéAPI has the art.
  const femaleForm = !inSpecial ? (form?.female ?? null) : null
  const femaleArt = femaleForm?.art.male ?? (!inSpecial ? form?.art.female : null) ?? null
  const styles = !inSpecial ? (form?.styles ?? []) : []
  const style = styles.find((s) => s.key === styleKey && !s.isDefault) ?? null
  const genderPair = Boolean(femaleArt) && !style
  const showFemale = genderPair && gender === 'female'
  const shown = showFemale && femaleForm ? femaleForm : form
  const types = style?.types ?? shown?.types ?? []
  // (Hisui's species show as "VIII · Hisui", not Galar)
  const genId = HISUI_SPECIES.includes(data?.id) ? HISUI_GEN : data?.gen
  const generation = list?.generations?.find((g) => g.id === genId)

  function altLabel() {
    return [
      data?.name,
      form?.label && form.kind !== 'original' ? `${form.label} form` : '',
      style ? style.label : '',
    ]
      .filter(Boolean)
      .join(', ')
  }

  // What the hero shows: labelled picture boxes — one, or several side by side (tap to select).
  let gallery = null
  if (form) {
    if (inSpecial && specialForms.length > 1) {
      gallery = {
        // The lit toggle already says Mega/Gigantamax, so "Mega (Curly)" → "Curly" in the boxes;
        // "Mega X" / "Mega Y" stay as they are.
        items: specialForms.map((f) => ({
          key: f.key,
          label: f.label.replace(/^(?:Mega|Primal|Gigantamax) \((.+)\)$/, '$1'),
          alt: `${data.name}, ${f.label}`,
          art: f.art.male,
          scale: sizeScale(f.heightM),
          breathe: breatheSeconds(f.heightM),
        })),
        selected: form.key,
        onSelect: (key) => {
          const next = specialForms.find((f) => f.key === key)
          setSpecialKey(key)
          requestCry(next.cry)
        },
      }
    } else if (genderPair) {
      gallery = {
        items: [
          {
            key: 'male',
            label: '♂ Male',
            badge: true,
            art: form.art.male,
            scale: sizeScale(form.heightM),
            breathe: breatheSeconds(form.heightM),
          },
          {
            key: 'female',
            label: '♀ Female',
            badge: true,
            art: femaleArt,
            scale: sizeScale(femaleForm?.heightM ?? form.heightM),
            breathe: breatheSeconds(femaleForm?.heightM ?? form.heightM),
          },
        ],
        selected: showFemale ? 'female' : 'male',
        onSelect: (key) => {
          setGender(key)
          requestCry(key === 'female' && femaleForm ? femaleForm.cry : form.cry)
        },
      }
    } else {
      // A single picture uses the same labelled box, so every Pokémon looks uniform.
      gallery = {
        items: [
          {
            key: 'single',
            label: style ? style.label : (form.label ?? data.name),
            art: style ? style.art : form.art.male,
            fallbackFrom: style ? style.fallbackFrom : null,
            scale: sizeScale(shown.heightM),
            breathe: breatheSeconds(shown.heightM),
            alt: altLabel(),
          },
        ],
        selected: 'single',
        onSelect: () => requestCry(shown.cry),
      }
    }
  }

  // Final picture lists (shiny / animated versions first when switched on).
  if (gallery) {
    gallery.items = gallery.items.map((item) =>
      animated || shiny
        ? { ...item, ...imageVariants(item.art, item.fallbackFrom ?? null, { animated, shiny }) }
        : item,
    )
  }
  const selectedItem = gallery?.items.find((item) => item.key === gallery.selected)
  const selectedSignature = selectedItem ? selectedItem.art.join('|') : null
  // Opened on a specific form (e.g. from the evolution chart): wait for all forms to arrive.
  const formsReady = Boolean(data) && (!data.partial || !initialForm)
  const pictureReady = formsReady && selectedSignature !== null && loadedArt.has(selectedSignature)

  useEffect(() => {
    if (!cryRequest || !pictureReady || playedRequest.current === cryRequest.n) return
    playedRequest.current = cryRequest.n
    playCry(id, cryRequest.url)
  }, [cryRequest, pictureReady, id])

  const chooseForm = (next) => {
    setFormKey(next.key)
    setStyleKey(null)
    setGender('male')
    requestCry(next.cry)
  }

  const toggleMode = (next) => {
    const turningOn = mode !== next
    setMode(turningOn ? next : 'base')
    setSpecialKey(null)
    const group = next === 'mega' ? megaForms : gmaxForms
    requestCry(turningOn ? group[0].cry : (baseForms.find((f) => f.key === formKey) ?? baseForms[0]).cry)
  }

  const toggleAnimated = () => {
    setAnimated((on) => {
      writePref('animated', !on)
      return !on
    })
  }

  const toggleShiny = () => {
    setShiny((on) => {
      writePref('shiny', !on)
      return !on
    })
  }

  const chooseTab = (next) => {
    setTab(next)
    memory.tab = next
  }


  return (
    <div className="app entry-page">
      <header className="entry-hero has-grid">
        <MovingGrid />
        <div className="entry-hero__bar">
          {/* Back to wherever you came from (list, team, quiz, PC…) */}
          <button type="button" className="icon-btn" onClick={() => goBack('/dex')} aria-label="Back">
            <Icon name="back" />
          </button>
          <a className="entry-hero__logo" href="#/dex" aria-label="Dexly: back to list">
            <DexlyLogo size="sm" />
          </a>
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

        {gallery ? (
          <Gallery {...gallery} name={data.name} animated={animated} shiny={shiny} onReady={markLoaded} />
        ) : (
          <div className="gallery gallery--1" aria-hidden="true">
            <div className="gallery__item gallery__item--loading">
              <span className="gallery__art">
                <span className="spinner spinner--light" />
              </span>
              <span className="skeleton skeleton--light skeleton--label" />
            </div>
          </div>
        )}

        {data && (
          <div className="anim-switch-row">
            <button
              type="button"
              role="switch"
              aria-checked={animated}
              className="anim-switch"
              onClick={toggleAnimated}
            >
              <span className="anim-switch__track" aria-hidden="true">
                <span className="anim-switch__thumb" />
              </span>
              Animated
            </button>
            <button
              type="button"
              className="form-toggle form-toggle--row form-toggle--shiny"
              aria-pressed={shiny}
              onClick={toggleShiny}
              aria-label="Shiny colours"
              title={shiny ? 'Shiny colours on' : 'Shiny colours off'}
            >
              <span className="shiny-btn__icon" style={{ '--icon': `url(${shinyIcon})` }} aria-hidden="true" />
            </button>
            {megaForms.length > 0 && (
              <button
                type="button"
                className="form-toggle form-toggle--row"
                aria-pressed={mode === 'mega'}
                onClick={() => toggleMode('mega')}
                aria-label={megaForms[0].label === 'Primal' ? 'Show Primal Reversion' : 'Show Mega Evolution'}
                title={megaForms[0].label === 'Primal' ? 'Primal Reversion' : 'Mega Evolution'}
              >
                <img src={megaIcon} alt="" width="28" height="28" />
              </button>
            )}
            {gmaxForms.length > 0 && (
              <button
                type="button"
                className="form-toggle form-toggle--row"
                aria-pressed={mode === 'gmax'}
                onClick={() => toggleMode('gmax')}
                aria-label="Show Gigantamax"
                title="Gigantamax"
              >
                <img src={gigantamaxIcon} alt="" width="28" height="28" />
              </button>
            )}
          </div>
        )}

        {data?.partial && (
          <p className="forms-loading" role="status">
            <span className="spinner spinner--light spinner--small" aria-hidden="true" /> Loading forms…
          </p>
        )}

        {data && !inSpecial && (baseForms.length > 1 || styles.length > 1) && (
          <div className="entry-controls">
            {baseForms.length > 1 && (
              <PillRow label="Form">
                {baseForms.map((f) => (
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
                    onClick={() => {
                      setStyleKey(s.key)
                      // Styles (Vivillon patterns, Flabébé colours, …) share their form's cry.
                      requestCry(shown.cry)
                    }}
                  >
                    {s.label}
                  </Pill>
                ))}
              </PillRow>
            )}

          </div>
        )}
      </header>

      <section className="entry-sheet">
        {result.status === 'loading' && <EntrySkeleton />}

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
              {tab === 'matchups' && types.length > 0 && <Matchups name={data.name} types={types} />}
              {tab === 'evolution' && (
                <Evolution
                  shiny={shiny}
                  chainUrl={data.evolutionChain}
                  currentId={data.id}
                  // Highlight the form being viewed (null = the default form).
                  currentForm={
                    inSpecial
                      ? null
                      : style
                        ? style.key
                        : showFemale && femaleForm
                          ? femaleForm.key
                          : form && form.kind !== 'original' && form.kind !== 'size'
                            ? form.key
                            : null
                  }
                />
              )}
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

// Tries each image URL in turn (animated GIF if on, official artwork, HOME render) until one
// loads. `fallbackFrom`: index where a style's own pictures end and the base form's begin.
// `scale`: true-to-size factor from the Pokémon's height (see lib/size.js). Animated GIFs are
// already drawn at in-game size, so they use one fixed zoom instead — their relative sizes stay
// as the games have them. With Animated on but no GIF, the still picture "breathes".
function Art({
  candidates,
  alt,
  fallbackFrom = null,
  scale = 1,
  breathe = null,
  size = 240,
  animated = false,
  shiny = false,
  onReady,
}) {
  const [index, setIndex] = useState(0)
  const [gifSize, setGifSize] = useState(null)
  const [loaded, setLoaded] = useState(false)
  const src = candidates[index]
  const isGif = src?.endsWith('.gif')
  const usedFallback = fallbackFrom !== null && fallbackFrom > 0 && index >= fallbackFrom
  // Say what PokéAPI couldn't provide for this picture (a missing animation breathes instead).
  const missing = usedFallback ? null : [shiny && !src?.includes('/shiny/') && 'shiny'].filter(Boolean)
  const breathing = animated && !isGif && loaded

  // Hidden until the GIF's real size is known, so it never flashes stretched.
  let style = isGif && !gifSize ? { opacity: 0 } : undefined
  if (isGif && gifSize) {
    const box = size * 0.96
    const longest = Math.max(gifSize.w, gifSize.h)
    // Same zoom for every GIF (2× in the big box), only shrunk if one wouldn't fit.
    const factor = Math.min((2 * size) / 220, box / longest)
    style = { width: gifSize.w * factor, height: gifSize.h * factor }
  }

  return (
    <>
      <span
        className="art-frame"
        style={!isGif && scale !== 1 ? { transform: `scale(${scale})` } : undefined}
      >
        <img
          src={src}
          alt={alt}
          width={size}
          height={size}
          className={[
            isGif ? 'is-animated' : '',
            breathing ? 'is-breathing' : '',
            loaded ? 'is-loaded' : 'is-loading',
          ]
            .filter(Boolean)
            .join(' ')}
          style={breathing && breathe ? { ...style, '--breathe-dur': `${breathe}s` } : style}
          fetchPriority="high"
          crossOrigin="anonymous"
          onLoad={(event) => {
            const img = event.currentTarget
            setGifSize(isGif ? { w: img.naturalWidth, h: img.naturalHeight } : null)
            setLoaded(true)
            onReady?.()
          }}
          onError={() => {
            setGifSize(null)
            if (index >= candidates.length - 1) {
              // Nothing left to try; don't hold up the cry forever.
              setLoaded(true)
              onReady?.()
            } else setIndex(index + 1)
          }}
        />
      </span>
      {!loaded && <RotomLoader className="art-spinner" size={Math.round(size * 0.22)} />}
      {usedFallback && <p className="entry-hero__note">No picture for this style in PokéAPI</p>}
      {missing?.length > 0 && <p className="entry-hero__note">No {missing.join(' or ')} in PokéAPI</p>}
    </>
  )
}

// Pictures side by side (gender pair, several Megas, several Gigantamax forms), or one picture
// in the same box. Only the gender pair carries a label (♂ / ♀). Tapping one selects it: its
// details show below and its cry plays.
function Gallery({ items, selected, onSelect, name, animated, shiny, onReady }) {
  const size = items.length === 1 ? 220 : items.length === 2 ? 160 : items.length === 3 ? 112 : 96
  return (
    <div className={`gallery gallery--${Math.min(items.length, 4)}`} role="group" aria-label="Variants">
      {items.map((item) => {
        const signature = item.art.join('|')
        return (
          <button
            key={item.key}
            type="button"
            className="gallery__item"
            aria-pressed={item.key === selected}
            aria-label={items.length > 1 ? item.label : undefined}
            onClick={() => onSelect(item.key)}
          >
            <span className="gallery__art">
              <Art
                key={signature}
                candidates={item.art}
                alt={item.alt ?? `${name}, ${item.label}`}
                size={size}
                scale={item.scale ?? 1}
                breathe={item.breathe ?? null}
                fallbackFrom={item.fallbackFrom ?? null}
                animated={animated}
                shiny={shiny}
                onReady={() => onReady(signature)}
              />
            </span>
            {item.badge && <span className="gallery__label">{item.label}</span>}
          </button>
        )
      })}
    </div>
  )
}

function EntryHead({ data, form, shown, style, types }) {
  // 'idle' | 'unsupported'
  const [cry, setCry] = useState('idle')
  const isAltForm = Boolean(form.label) && form.kind !== 'original'

  const replayCry = async () => {
    const played = await playCry(data.id, shown.cry)
    setCry(played ? 'idle' : 'unsupported')
  }

  return (
    <>
      <div className="entry-head">
        <div>
          <span className="entry-head__num">
            No. {formatNumber(data.id).slice(1)}
            <EntryStatus id={data.id} />
          </span>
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

      <div className="entry-types-row">
        <ul className="type-list" aria-label="Types">
          {types.map((type) => (
            <li key={type} className="type-badge" style={typeStyle(type)}>
              {type}
            </li>
          ))}
        </ul>
        <TeamButton
          id={data.id}
          // (the form's own Pokémon id, from its artwork's file name)
          form={isAltForm ? formPokemonId(form) : null}
          name={isAltForm ? `${data.name} (${form.label})` : data.name}
        />
      </div>
    </>
  )
}

// A form's own Pokémon id (Alolan Raichu: 10100), from its official artwork's file name
const formPokemonId = (form) => {
  const url = [...(form?.art?.male ?? [])].reverse().find((u) => /\/official-artwork\/(\d+)\.png$/.test(u))
  return url ? Number(url.match(/(\d+)\.png$/)[1]) : null
}

// Add the Pokémon (in the form being viewed) to My Team, or take it off — only if you've caught
// it (it's your partner or in your PC Box).
function TeamButton({ id, form, name }) {
  const team = useTeam()
  const partner = usePartner()
  const box = useBox()
  const dexStats = savedDexStats()
  const mine = [partner, ...box].filter((p) => p && p.id === id && (p.form ?? null) === (form ?? null))
  const member = mine.find((p) => team.some((m) => m.uid === p.uid)) ?? mine[0] ?? null
  if (!member)
    return (
      <span className="team-btn is-blocked" title="Catch it in the Adventure to add it to your team">
        Catch it to add to your team
      </span>
    )
  const key = `own:${member.uid}`
  const inTeam = team.some((m) => m.key === key)
  const full = !inTeam && team.length >= TEAM_MAX
  return (
    <button
      type="button"
      className={`team-btn${inTeam ? ' is-in' : ''}`}
      disabled={full}
      onClick={() => (inTeam ? removeFromTeam(key) : addToTeam(ownedMember(member, dexStats)))}
      aria-label={inTeam ? `Remove ${name} from your team` : `Add ${name} to your team`}
    >
      <Icon name={inTeam ? 'check' : 'plus'} size={16} />
      {inTeam ? `In team · ${team.length}/${TEAM_MAX}` : full ? 'Team full' : 'Add to team'}
    </button>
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

      <Abilities abilities={shown.abilities} />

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

    </>
  )
}

function GenderRatio({ rate }) {
  if (rate <= 0 || rate === 8) {
    const text = rate < 0 ? 'Genderless' : rate === 0 ? '♂ Male only' : '♀ Female only'
    return (
      <div className="gender">
        <span className="gender__label">Gender</span>
        <span className="gender__none">{text}</span>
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

// Placeholder for the white panel while the entry loads.
function EntrySkeleton() {
  return (
    <div className="entry-skeleton" aria-busy="true" aria-label="Loading">
      <span className="skeleton skeleton--title" />
      <span className="skeleton skeleton--line" style={{ width: '40%' }} />
      <span className="skeleton skeleton--chip" />
      <span className="skeleton skeleton--tabs" />
      <span className="skeleton skeleton--line" />
      <span className="skeleton skeleton--line" style={{ width: '85%' }} />
      <span className="skeleton skeleton--line" style={{ width: '70%' }} />
    </div>
  )
}

// Caught / Seen, from your Adventure (Pokédex progress)
function EntryStatus({ id }) {
  const progress = useDexProgress()
  const status = dexStatus(progress, id)
  if (!status) return null
  return (
    <span className={`entry-status entry-status--${status}`}>
      <DexMark status={status} size={13} label={false} />
      {status === 'caught' ? 'Caught' : 'Seen'}
    </span>
  )
}
