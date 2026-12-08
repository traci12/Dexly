import { useEffect, useMemo, useRef, useState } from 'react'

import RegionIcon from '../../components/RegionIcon.jsx'
import RibbonButton from '../../components/RibbonButton.jsx'
import useBox from '../../hooks/useBox.js'
import useTeam from '../../hooks/useTeam.js'
import { ITEMS, itemSprite } from '../../lib/bag.js'
import { abilityName, abilityOf } from '../../lib/abilities.js'
import { buzzPhone } from '../../lib/buzz.js'
import { playPokemonCry } from '../../lib/cry.js'
import { loadDexStats, savedDexStats } from '../../lib/dexStats.js'
import { ballOf, genderOf, partnerName, releaseOwned, renameOwned, switchPartner } from '../../lib/partner.js'
import { SPRITES } from '../../lib/pokeapi.js'
import { ribbonsOf } from '../../lib/ribbons.js'
import { sfxClick, sfxFlash, sfxRun, sfxTab } from '../../lib/sfx.js'
import { TYPE_COLORS, typeStyle } from '../../lib/types.js'
import { dropFromTeam } from '../../lib/team.js'
import { heldIds } from '../../lib/held.js'
import BoxPortrait, { HeldIcons } from './BoxPortrait.jsx'
import './PCBox.css'

// The PC Box, like the games': each region (by the Pokémon's own region — its Pokédex number, or
// its regional form) holds up to 510, 30 to a Box page — ◀ ▶ turn the pages (Box 1–17), the region
// badges under the title switch regions (each region's own Pokédex device). Tap a Pokémon to see it
// as before (the forms it can turn into as silhouettes, everything it holds in a row under it) and
// make it your partner.

const BOX_CAPACITY = 510
const PAGE_SIZE = 30 // (a Box page: 6 × 5)
const PAGES = Math.ceil(BOX_CAPACITY / PAGE_SIZE) // (17 Boxes of 30 — 510 in all)

// [region id, name, first and last national Pokédex number]
const REGIONS = [
  ['kanto', 'Kanto', 1, 151],
  ['johto', 'Johto', 152, 251],
  ['hoenn', 'Hoenn', 252, 386],
  ['sinnoh', 'Sinnoh', 387, 493],
  ['unova', 'Unova', 494, 649],
  ['kalos', 'Kalos', 650, 721],
  ['alola', 'Alola', 722, 809],
  ['galar', 'Galar', 810, 898],
  ['hisui', 'Hisui', 899, 905],
  ['paldea', 'Paldea', 906, 1025],
]

/** A Pokémon's home region: its regional form's (Alolan Vulpix → Alola), else its Pokédex number's. */
function homeRegion(p, dexStats) {
  const regional = p.form && dexStats?.forms?.[p.form]?.[1]
  if (regional) return regional
  return REGIONS.find(([, , first, last]) => p.id >= first && p.id <= last)?.[0] ?? 'paldea'
}

// how a Box can be sorted, and what it can show
const SORTS = [
  ['dex', 'Dex No.'],
  ['level', 'Level'],
  ['recent', 'Recently caught'],
  ['name', 'Name'],
]
const SORTERS = {
  dex: (a, b) => a.id - b.id || (a.form ?? 0) - (b.form ?? 0) || (a.caughtOn ?? '').localeCompare(b.caughtOn ?? ''),
  level: (a, b) => b.level - a.level || a.id - b.id,
  recent: (a, b) => (b.caughtOn ?? '').localeCompare(a.caughtOn ?? '') || b.id - a.id,
  name: (a, b) => partnerName(a).localeCompare(partnerName(b)) || a.id - b.id,
}
const NAME_MAX = 12

const sprite = (p) => `${SPRITES}/${p.shiny ? 'shiny/' : ''}${p.form ?? p.id}.png`

export default function PCBox() {
  const box = useBox()
  const team = useTeam()
  const [dexStats, setDexStats] = useState(savedDexStats)
  const [selected, setSelected] = useState(null) // a uid
  const [at, setAt] = useState(null) // the region you're looking at (a region id)
  const [page, setPage] = useState(0) // its Box page (0 – 16)
  const [sort, setSort] = useState('dex')
  const [show, setShow] = useState('all') // all | shiny | team | held | a type
  const [selecting, setSelecting] = useState(false) // choosing several to release
  const [picks, setPicks] = useState(() => new Set()) // the uids chosen
  const [confirm, setConfirm] = useState(null) // 'one' | 'many' — "Release…?"
  const [renaming, setRenaming] = useState(null) // the name being typed
  const [line, setLine] = useState(null)
  const summaryRef = useRef(null)

  useEffect(() => {
    if (dexStats) return
    let alive = true
    loadDexStats()
      .then((data) => alive && setDexStats(data))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [dexStats])

  // what's shown: everyone, shiny ones, the ones in your team, the ones holding items, or one type
  const shows = (p) =>
    show === 'all'
      ? true
      : show === 'shiny'
        ? Boolean(p.shiny)
        : show === 'team'
          ? team.some((m) => m.uid === p.uid)
          : show === 'held'
            ? heldIds(p).length > 0
            : (dexStats?.types?.[p.form ?? p.id] ?? dexStats?.types?.[p.id] ?? []).includes(show)
  // each region's Box: its Pokémon (up to 510), sorted as you chose
  const boxes = useMemo(
    () =>
      REGIONS.map(([region, name]) => ({
        region,
        name,
        mons: box
          .filter((p) => homeRegion(p, dexStats) === region && shows(p))
          .sort(SORTERS[sort])
          .slice(0, BOX_CAPACITY),
      })),
    [box, dexStats, sort, show, team], // eslint-disable-line react-hooks/exhaustive-deps
  )
  // (start on the first Box with something in it)
  const index = at
    ? boxes.findIndex((b) => b.region === at)
    : Math.max(
        0,
        boxes.findIndex((b) => b.mons.length),
      )
  const current = boxes[index]
  const first = page * PAGE_SIZE
  const cells = Math.min(PAGE_SIZE, BOX_CAPACITY - first)

  const inParty = new Set(team.map((m) => m.uid).filter(Boolean))
  const chosen = selected ? box.find((p) => p.uid === selected) : null
  const gender = chosen ? genderOf(chosen, dexStats) : undefined
  const ability = chosen ? abilityOf(dexStats, chosen) : null
  const types = chosen ? (dexStats?.types?.[chosen.form ?? chosen.id] ?? dexStats?.types?.[chosen.id] ?? []) : []

  // the picked Pokémon's card comes into view
  useEffect(() => {
    if (selected) summaryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [selected])

  const openBox = (region) => {
    sfxTab()
    setAt(region)
    setPage(0)
    setSelected(null)
    setConfirm(null)
  }
  // ◀ ▶: the region's next 30 spaces (round from Box 17 back to Box 1)
  const go = (step) => {
    sfxTab()
    setAt(current.region)
    setPage((page + step + PAGES) % PAGES)
    setSelected(null)
  }

  const pick = (p) => {
    sfxClick()
    setConfirm(null)
    setRenaming(null)
    if (selecting) {
      const next = new Set(picks)
      if (next.has(p.uid)) next.delete(p.uid)
      else next.add(p.uid)
      return setPicks(next)
    }
    if (p.uid === selected) return setSelected(null)
    setSelected(p.uid)
    playPokemonCry(p)
  }
  const startSelecting = () => {
    sfxClick()
    setSelecting(!selecting)
    setPicks(new Set())
    setSelected(null)
    setConfirm(null)
  }
  // Release: gone for good — nothing in return; they leave your team too
  const release = (uids) => {
    const names = box.filter((p) => uids.includes(p.uid)).map(partnerName)
    const n = releaseOwned(uids)
    if (!n) return
    dropFromTeam(uids)
    sfxRun()
    buzzPhone(30)
    setConfirm(null)
    setSelected(null)
    setPicks(new Set())
    setSelecting(false)
    setLine(n === 1 ? `${names[0]} was released. Bye-bye, ${names[0]}!` : `${n} Pokémon were released. Bye-bye!`)
  }
  const saveName = () => {
    renameOwned(chosen.uid, renaming)
    sfxClick()
    setRenaming(null)
  }
  // the ones you're about to release that are special: shiny, a gift, in your team
  const warnings = (list) =>
    [
      list.some((p) => p.shiny) && 'shiny',
      list.some((p) => p.gift) && 'Mystery Gift',
      list.some((p) => inParty.has(p.uid)) && 'in your team',
    ].filter(Boolean)
  const makePartner = (p) => {
    const i = box.findIndex((x) => x.uid === p.uid)
    const next = i >= 0 ? switchPartner(i) : null
    if (!next) return
    sfxFlash()
    buzzPhone([40, 50, 40])
    playPokemonCry(next)
    setSelected(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <section className="pc-storage" aria-label="PC Box">
      <h2 className="caught__title">
        PC Box <span>{box.length}</span>
      </h2>

      <div className="pc-storage__regions" role="group" aria-label="Regions">
        {boxes.map((b) => (
          <button
            key={b.region}
            type="button"
            className={`pc-storage__region${b.region === current.region ? ' is-on' : ''}${b.mons.length ? '' : ' is-none'}`}
            onClick={() => openBox(b.region)}
            aria-pressed={b.region === current.region}
            data-sfx="off"
          >
            <RegionIcon region={b.region} size={50} />
            <span>{b.name}</span>
            <small>{b.mons.length}</small>
          </button>
        ))}
      </div>

      <div className="pc-storage__tools">
        <label>
          <span>Sort</span>
          <select value={sort} onChange={(event) => setSort(event.target.value)}>
            {SORTS.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Show</span>
          <select
            value={show}
            onChange={(event) => {
              setShow(event.target.value)
              setPage(0)
              setSelected(null)
            }}
          >
            <option value="all">All</option>
            <option value="shiny">Shiny ✨</option>
            <option value="team">In your team</option>
            <option value="held">Holding items</option>
            <optgroup label="Type">
              {Object.keys(TYPE_COLORS).map((t) => (
                <option key={t} value={t}>
                  {t[0].toUpperCase() + t.slice(1)}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
        <button
          type="button"
          className={`pc-storage__select${selecting ? ' is-on' : ''}`}
          onClick={startSelecting}
          data-sfx="off"
        >
          {selecting ? 'Done' : 'Select'}
        </button>
      </div>

      {selecting && (
        <div className="pc-storage__picking">
          {confirm === 'many' ? (
            <>
              <span>
                Release {picks.size} Pokémon? They’ll be gone for good
                {(() => {
                  const w = warnings(box.filter((p) => picks.has(p.uid)))
                  return w.length ? ` — some are ${w.join(', ')}` : ''
                })()}
                .
              </span>
              <span className="pc-storage__confirm">
                <button type="button" className="is-danger" onClick={() => release([...picks])}>
                  Release
                </button>
                <button type="button" onClick={() => setConfirm(null)}>
                  Keep
                </button>
              </span>
            </>
          ) : (
            <>
              <span>{picks.size ? `${picks.size} selected` : 'Tap Pokémon to select them'}</span>
              <button type="button" className="is-danger" onClick={() => setConfirm('many')} disabled={!picks.size}>
                Release{picks.size ? ` ${picks.size}` : ''}
              </button>
            </>
          )}
        </div>
      )}

      <div className={`pc-storage__frame is-${current.region}${selecting ? ' is-selecting' : ''}`}>
        <div className="pc-storage__bar">
          <button
            type="button"
            className="pc-storage__arrow"
            onClick={() => go(-1)}
            aria-label="Previous Box page"
            data-sfx="off"
          >
            ◀
          </button>
          <span className="pc-storage__name">
            <RegionIcon region={current.region} size={30} />
            {current.name} {page + 1}
            <small>
              {current.mons.length}/{BOX_CAPACITY}
            </small>
          </span>
          <button
            type="button"
            className="pc-storage__arrow"
            onClick={() => go(1)}
            aria-label="Next Box page"
            data-sfx="off"
          >
            ▶
          </button>
        </div>
        <ul className="pc-storage__grid" aria-label={`${current.name} Box ${page + 1} (${first + 1}–${first + cells})`}>
          {Array.from({ length: cells }, (_, i) => {
            const p = current.mons[first + i]
            if (!p) return <li key={`empty-${i}`} className="pc-storage__cell is-empty" aria-hidden="true" />
            const out = inParty.has(p.uid)
            return (
              <li key={p.uid} className="pc-storage__cell">
                <button
                  type="button"
                  className={`pc-storage__mon${selected === p.uid ? ' is-selected' : ''}${picks.has(p.uid) ? ' is-picked' : ''}`}
                  onClick={() => pick(p)}
                  aria-label={`${partnerName(p)}, Lv. ${p.level}${out ? ', in your party' : ''}`}
                  aria-pressed={selecting ? picks.has(p.uid) : selected === p.uid}
                  data-sfx="off"
                >
                  <img src={sprite(p)} alt="" width="56" height="56" loading="lazy" />
                  {p.shiny && (
                    <span className="pc-storage__shiny" aria-hidden="true">
                      ✦
                    </span>
                  )}
                  {out && <span className="pc-storage__party-mark" title="In your party" aria-hidden="true" />}
                  {selecting && (
                    <span className="pc-storage__check" aria-hidden="true">
                      {picks.has(p.uid) ? '✓' : ''}
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      {chosen ? (
        <div className="pc-storage__summary" ref={summaryRef}>
          <div className="caught-card pc-storage__card">
            <div className="pc-storage__pic">
              <BoxPortrait p={chosen} showHeld={false} />
            </div>
            <div className="pc-storage__info">
              {renaming !== null ? (
                <form
                  className="pc-storage__rename"
                  onSubmit={(event) => {
                    event.preventDefault()
                    saveName()
                  }}
                >
                  <input
                    value={renaming}
                    onChange={(event) => setRenaming(event.target.value.slice(0, NAME_MAX))}
                    maxLength={NAME_MAX}
                    placeholder={chosen.species}
                    aria-label="Nickname"
                    autoFocus
                  />
                  <button type="submit">OK</button>
                </form>
              ) : (
                <b className="pc-storage__title">
                  {partnerName(chosen)}
                  {!chosen.special && (
                    <button
                      type="button"
                      className="pc-storage__pencil"
                      onClick={() => setRenaming(chosen.nickname ?? '')}
                      aria-label={`Give ${partnerName(chosen)} a nickname`}
                      title="Nickname"
                    >
                      ✎
                    </button>
                  )}
                  {gender && (
                    <span className={`pc-storage__gender is-${gender}`} title={gender === 'female' ? 'Female' : 'Male'}>
                      {gender === 'female' ? '♀' : '♂'}
                    </span>
                  )}
                </b>
              )}
              <span className="pc-storage__level">
                Lv. {chosen.level}
                {inParty.has(chosen.uid) && ' · in your party'}
              </span>
              <HeldIcons p={chosen} />
              {ribbonsOf(chosen).length > 0 && (
                <span className="caught-card__ribbons">
                  {ribbonsOf(chosen).map((r) => (
                    <RibbonButton key={r.id} id={r.id} size={20} />
                  ))}
                </span>
              )}
              {confirm === 'one' ? (
                <div className="pc-storage__confirm-one">
                  <span>
                    Release {partnerName(chosen)}? It’ll be gone for good
                    {warnings([chosen]).length ? ` — it's ${warnings([chosen]).join(', ')}` : ''}.
                  </span>
                  <span className="pc-storage__confirm">
                    <button type="button" className="is-danger" onClick={() => release([chosen.uid])}>
                      Release
                    </button>
                    <button type="button" onClick={() => setConfirm(null)}>
                      Keep
                    </button>
                  </span>
                </div>
              ) : (
                <span className="pc-storage__actions">
                  <button type="button" onClick={() => makePartner(chosen)}>
                    Make partner
                  </button>
                  <button type="button" className="pc-storage__release" onClick={() => setConfirm('one')}>
                    Release
                  </button>
                </span>
              )}
            </div>
            <dl className="pc-storage__facts">
              <div>
                <dt>Gender</dt>
                <dd>
                  {gender === undefined
                    ? '—'
                    : gender === null
                      ? 'Unknown'
                      : gender === 'female'
                        ? '♀ Female'
                        : '♂ Male'}
                </dd>
              </div>
              <div>
                <dt>Ability</dt>
                <dd>{ability ? `${abilityName(ability.name)}${ability.hidden ? ' (hidden)' : ''}` : '—'}</dd>
              </div>
              <div>
                <dt>Type</dt>
                <dd className="pc-storage__types">
                  {types.map((t) => (
                    <span key={t} className="dex-card__type" style={typeStyle(t)}>
                      {t}
                    </span>
                  ))}
                </dd>
              </div>
              <div>
                <dt>Ball</dt>
                <dd>
                  <img className="ball-icon" src={itemSprite(ballOf(chosen))} alt="" width="18" height="18" />
                  {ITEMS[ballOf(chosen)]?.name ?? 'Cherish Ball'}
                </dd>
              </div>
              <div>
                <dt>Shiny</dt>
                <dd>{chosen.shiny ? '✨ Yes' : 'No'}</dd>
              </div>
              <div>
                <dt>Met</dt>
                <dd>{chosen.gift ? `🎁 ${chosen.gift}` : chosen.caughtOn ? `Caught ${chosen.caughtOn}` : 'Caught'}</dd>
              </div>
            </dl>
          </div>
        </div>
      ) : (
        <p className="pc-storage__line">
          {line ??
            (box.length
              ? 'Tap a Pokémon to see it — make it your partner, give it a nickname or release it.'
              : 'Your Box is empty. Catch wild Pokémon in the Adventure — as many as you like — and they’ll wait for you here.')}
        </p>
      )}
    </section>
  )
}
