import { useEffect, useMemo, useRef, useState } from 'react'

import RegionIcon from '../../components/RegionIcon.jsx'
import RibbonIcon from '../../components/RibbonIcon.jsx'
import useBox from '../../hooks/useBox.js'
import usePartner from '../../hooks/usePartner.js'
import useTeam from '../../hooks/useTeam.js'
import { ITEMS, itemSprite } from '../../lib/bag.js'
import { buzzPhone } from '../../lib/buzz.js'
import { playPokemonCry } from '../../lib/cry.js'
import { loadDexStats, savedDexStats } from '../../lib/dexStats.js'
import { ballOf, partnerName, switchPartner } from '../../lib/partner.js'
import { SPRITES } from '../../lib/pokeapi.js'
import { ribbonsOf } from '../../lib/ribbons.js'
import { sfxClick, sfxFlash, sfxTab } from '../../lib/sfx.js'
import { memberOwned, TEAM_MAX } from '../../lib/team.js'
import BoxPortrait from './BoxPortrait.jsx'
import './PCBox.css'

// The PC Box, like the games': one Box per region (by the Pokémon's own region — its Pokédex number,
// or its regional form), up to 500 each, with your party under it (just to see — My Team changes
// it). Tap a Pokémon to see it as before (the forms it can turn into as silhouettes, everything it
// holds in a row under it) and make it your partner. The region badges are each region's own
// Pokédex device.

const BOX_CAPACITY = 500
const MIN_CELLS = 30 // (an emptier Box still shows 6 × 5)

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

const sprite = (p) => `${SPRITES}/${p.shiny ? 'shiny/' : ''}${p.form ?? p.id}.png`

export default function PCBox() {
  const box = useBox()
  const partner = usePartner()
  const team = useTeam()
  const [dexStats, setDexStats] = useState(savedDexStats)
  const [selected, setSelected] = useState(null) // a uid
  const [at, setAt] = useState(null) // the Box you're looking at (a region id)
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

  // each region's Box: its Pokémon by Pokédex number (up to 500)
  const boxes = useMemo(
    () =>
      REGIONS.map(([region, name]) => ({
        region,
        name,
        mons: box
          .filter((p) => homeRegion(p, dexStats) === region)
          .sort(
            (a, b) =>
              a.id - b.id || (a.form ?? 0) - (b.form ?? 0) || (a.caughtOn ?? '').localeCompare(b.caughtOn ?? ''),
          )
          .slice(0, BOX_CAPACITY),
      })),
    [box, dexStats],
  )
  // (start on the first Box with something in it)
  const index = at
    ? boxes.findIndex((b) => b.region === at)
    : Math.max(
        0,
        boxes.findIndex((b) => b.mons.length),
      )
  const current = boxes[index]
  const cells = Math.min(BOX_CAPACITY, Math.max(MIN_CELLS, Math.ceil(current.mons.length / 6) * 6))

  const inParty = new Set(team.map((m) => m.uid).filter(Boolean))
  const party = team.map((m) => ({ key: m.key, p: memberOwned(m) })).filter((m) => m.p)
  const chosen = selected ? box.find((p) => p.uid === selected) : null

  // the picked Pokémon's card comes into view
  useEffect(() => {
    if (selected) summaryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [selected])

  const openBox = (region) => {
    sfxTab()
    setAt(region)
    setSelected(null)
  }
  const go = (step) => openBox(boxes[(index + step + boxes.length) % boxes.length].region)

  const pick = (p) => {
    sfxClick()
    if (p.uid === selected) return setSelected(null)
    setSelected(p.uid)
    playPokemonCry(p)
  }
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

      <div className={`pc-storage__frame is-${current.region}`}>
        <div className="pc-storage__bar">
          <button
            type="button"
            className="pc-storage__arrow"
            onClick={() => go(-1)}
            aria-label="Previous Box"
            data-sfx="off"
          >
            ◀
          </button>
          <span className="pc-storage__name">
            <RegionIcon region={current.region} size={30} />
            {current.name}
            <small>
              {current.mons.length}/{BOX_CAPACITY}
            </small>
          </span>
          <button
            type="button"
            className="pc-storage__arrow"
            onClick={() => go(1)}
            aria-label="Next Box"
            data-sfx="off"
          >
            ▶
          </button>
        </div>
        <ul className={`pc-storage__grid${cells > MIN_CELLS ? ' is-long' : ''}`} aria-label={`${current.name} Box`}>
          {Array.from({ length: cells }, (_, i) => {
            const p = current.mons[i]
            if (!p) return <li key={`empty-${i}`} className="pc-storage__cell is-empty" aria-hidden="true" />
            const out = inParty.has(p.uid)
            return (
              <li key={p.uid} className="pc-storage__cell">
                <button
                  type="button"
                  className={`pc-storage__mon${selected === p.uid ? ' is-selected' : ''}`}
                  onClick={() => pick(p)}
                  aria-label={`${partnerName(p)}, Lv. ${p.level}${out ? ', in your party' : ''}`}
                  aria-pressed={selected === p.uid}
                  data-sfx="off"
                >
                  <img src={sprite(p)} alt="" width="56" height="56" loading="lazy" />
                  {p.shiny && (
                    <span className="pc-storage__shiny" aria-hidden="true">
                      ✦
                    </span>
                  )}
                  {out && <span className="pc-storage__party-mark" title="In your party" aria-hidden="true" />}
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      {chosen ? (
        <div className="pc-storage__summary" ref={summaryRef}>
          <div className="caught-card">
            <BoxPortrait p={chosen} heldBelow />
            <b>
              <img
                className="ball-icon"
                src={itemSprite(ballOf(chosen))}
                alt={ITEMS[ballOf(chosen)]?.name ?? 'Cherish Ball'}
                title={`Caught in a ${ITEMS[ballOf(chosen)]?.name ?? 'Cherish Ball'}`}
                width="18"
                height="18"
              />
              {partnerName(chosen)}
              {chosen.shiny && (
                <span className="caught-card__shiny" title="Shiny">
                  {' '}
                  ✨
                </span>
              )}
            </b>
            <span>
              Lv. {chosen.level}
              {chosen.gift && (
                <span className="caught-card__gift" title={`Mystery Gift: ${chosen.gift}`}>
                  {' '}
                  🎁
                </span>
              )}
              {inParty.has(chosen.uid) && ' · in your party'}
            </span>
            {ribbonsOf(chosen).length > 0 && (
              <span className="caught-card__ribbons">
                {ribbonsOf(chosen).map((r) => (
                  <RibbonIcon key={r.id} id={r.id} size={20} />
                ))}
              </span>
            )}
            <button type="button" onClick={() => makePartner(chosen)}>
              Make partner
            </button>
          </div>
        </div>
      ) : (
        <p className="pc-storage__line">
          {box.length
            ? 'Tap a Pokémon to see it — and make it your partner.'
            : 'Your Box is empty. Catch wild Pokémon in the Adventure — as many as you like — and they’ll wait for you here.'}
        </p>
      )}

      <div className="pc-storage__regions" role="group" aria-label="Boxes">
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

      <div className="pc-storage__party" aria-label="Your party">
        <span className="pc-storage__party-title">
          Party{' '}
          <small>
            {party.length}/{TEAM_MAX} · change it in Team
          </small>
        </span>
        <ul>
          {Array.from({ length: TEAM_MAX }, (_, i) => {
            const slot = party[i]
            if (!slot) return <li key={`none-${i}`} className="pc-storage__slot is-empty" aria-hidden="true" />
            const isPartner = partner?.uid === slot.p.uid
            return (
              <li key={slot.key} className="pc-storage__slot" title={`${partnerName(slot.p)}, Lv. ${slot.p.level}`}>
                <img src={sprite(slot.p)} alt={partnerName(slot.p)} width="48" height="48" />
                {isPartner && (
                  <span className="pc-storage__partner-mark" title="Your partner" aria-hidden="true">
                    ♥
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
