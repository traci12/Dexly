import { useEffect, useMemo, useRef, useState } from 'react'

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
import { sfxBlip, sfxClick, sfxFlash, sfxSendOut, sfxTab } from '../../lib/sfx.js'
import { addToTeam, memberOwned, ownedMember, removeFromTeam, TEAM_MAX } from '../../lib/team.js'
import BoxPortrait from './BoxPortrait.jsx'
import './PCBox.css'

// The PC Box, like the games': one Box per region (by the Pokémon's own region — its Pokédex number,
// or its regional form), 30 to a Box (Kanto 1, Kanto 2… when there are more), your party under it.
// Three modes, as in the games:
// - Summary: tap a Pokémon to see it — make it your partner, or take it out / put it back
// - Withdraw: tap a Pokémon in the Box and it joins your party (My Team)
// - Deposit: tap a Pokémon in your party and it goes back to the Box

const BOX_SIZE = 30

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

const HINTS = {
  look: 'Tap a Pokémon to see it.',
  withdraw: 'Which Pokémon will you take? Tap one in the Box to add it to your party.',
  deposit: 'Which Pokémon will you put back? Tap one in your party.',
}

export default function PCBox() {
  const box = useBox()
  const partner = usePartner()
  const team = useTeam()
  const [dexStats, setDexStats] = useState(savedDexStats)
  const [mode, setMode] = useState('look')
  const [selected, setSelected] = useState(null) // a uid
  const [line, setLine] = useState(null)
  const [popped, setPopped] = useState(null) // { uid, key } — the cell that just moved
  const summaryRef = useRef(null)
  const regionsRef = useRef(null)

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

  // the Boxes: each region's Pokémon by Pokédex number, 30 to a Box (at least one Box each)
  const boxes = useMemo(() => {
    const list = []
    for (const [region, name] of REGIONS) {
      const mons = box
        .filter((p) => homeRegion(p, dexStats) === region)
        .sort(
          (a, b) => a.id - b.id || (a.form ?? 0) - (b.form ?? 0) || (a.caughtOn ?? '').localeCompare(b.caughtOn ?? ''),
        )
      const pages = Math.max(1, Math.ceil(mons.length / BOX_SIZE))
      for (let i = 0; i < pages; i++)
        list.push({
          region,
          name: pages > 1 ? `${name} ${i + 1}` : name,
          mons: mons.slice(i * BOX_SIZE, (i + 1) * BOX_SIZE),
          total: mons.length,
        })
    }
    return list
  }, [box, dexStats])

  // start on the first Box with something in it
  const [at, setAt] = useState(null)
  const index =
    at ??
    Math.max(
      0,
      boxes.findIndex((b) => b.mons.length),
    )
  const current = boxes[Math.min(index, boxes.length - 1)]

  // the picked Pokémon's summary comes into view; so does the Box's region chip
  useEffect(() => {
    if (selected) summaryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [selected])
  useEffect(() => {
    // (sideways only — the page itself stays put)
    const strip = regionsRef.current
    const chip = strip?.querySelector('.is-on')
    if (chip) strip.scrollTo({ left: chip.offsetLeft - (strip.clientWidth - chip.clientWidth) / 2, behavior: 'smooth' })
  }, [current.region])

  const inParty = new Set(team.map((m) => m.uid).filter(Boolean))
  const party = team.map((m) => ({ member: m, p: memberOwned(m) })).filter((m) => m.p)
  const chosen = selected ? (box.find((p) => p.uid === selected) ?? (partner?.uid === selected ? partner : null)) : null

  const say = (text) => setLine(text)
  const pop = (uid) => setPopped({ uid, key: Math.random() })

  const go = (step) => {
    sfxTab()
    setAt((index + step + boxes.length) % boxes.length)
  }
  const jump = (region) => {
    sfxTab()
    setAt(boxes.findIndex((b) => b.region === region))
  }

  const withdraw = (p) => {
    if (inParty.has(p.uid)) return say(`${partnerName(p)} is already in your party!`)
    if (team.length >= TEAM_MAX) return say(`Your party is full! Deposit a Pokémon first.`)
    if (!addToTeam(ownedMember(p, dexStats))) return
    sfxSendOut()
    buzzPhone([20, 30, 20])
    pop(p.uid)
    say(`${partnerName(p)} was taken out of the Box and joined your party!`)
  }
  const deposit = (p) => {
    const member = team.find((m) => m.uid === p.uid)
    if (!member) return
    removeFromTeam(member.key)
    sfxBlip()
    buzzPhone(20)
    pop(p.uid)
    say(`${partnerName(p)} was put back in the PC Box.`)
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

  const tapBox = (p) => {
    if (mode === 'withdraw') return withdraw(p)
    sfxClick()
    setSelected(p.uid === selected ? null : p.uid)
    if (p.uid !== selected) playPokemonCry(p)
  }
  const tapParty = (p) => {
    if (mode === 'deposit') return deposit(p)
    sfxClick()
    setSelected(p.uid === selected ? null : p.uid)
  }
  const switchMode = (next) => {
    sfxClick()
    setMode(next)
    setSelected(null)
    setLine(null)
  }

  return (
    <section className="pc-storage" aria-label="PC Box">
      <h2 className="caught__title">
        PC Box <span>{box.length}</span>
      </h2>

      <div className="pc-storage__modes" role="tablist" aria-label="PC mode">
        {[
          ['look', 'Summary'],
          ['withdraw', 'Withdraw'],
          ['deposit', 'Deposit'],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={mode === id}
            className={mode === id ? 'is-on' : ''}
            onClick={() => switchMode(id)}
            data-sfx="off"
          >
            {label}
          </button>
        ))}
      </div>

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
            {current.name}
            <small>
              {current.mons.length}/{BOX_SIZE}
            </small>
          </span>
          <button type="button" className="pc-storage__arrow" onClick={() => go(1)} aria-label="Next Box" data-sfx="off">
            ▶
          </button>
        </div>
        <ul className="pc-storage__grid" aria-label={`${current.name} Box`}>
          {Array.from({ length: BOX_SIZE }, (_, i) => {
            const p = current.mons[i]
            if (!p) return <li key={`empty-${i}`} className="pc-storage__cell is-empty" aria-hidden="true" />
            const out = inParty.has(p.uid)
            return (
              <li key={p.uid} className="pc-storage__cell">
                <button
                  type="button"
                  className={`pc-storage__mon${out ? ' is-out' : ''}${selected === p.uid ? ' is-selected' : ''}${popped?.uid === p.uid ? ' is-popped' : ''}`}
                  onClick={() => tapBox(p)}
                  aria-label={`${partnerName(p)}, Lv. ${p.level}${out ? ', in your party' : ''}`}
                  data-sfx="off"
                >
                  <img
                    key={popped?.uid === p.uid ? popped.key : 'still'}
                    src={sprite(p)}
                    alt=""
                    width="56"
                    height="56"
                    loading="lazy"
                  />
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

      <div className="pc-storage__regions" aria-label="Boxes" ref={regionsRef}>
        {REGIONS.map(([region, name]) => {
          const count = boxes.find((b) => b.region === region)?.total ?? 0
          return (
            <button
              key={region}
              type="button"
              className={`pc-storage__region is-${region}${current.region === region ? ' is-on' : ''}${count ? '' : ' is-none'}`}
              onClick={() => jump(region)}
              data-sfx="off"
            >
              {name} <b>{count}</b>
            </button>
          )
        })}
      </div>

      <div className="pc-storage__party" aria-label="Your party">
        <span className="pc-storage__party-title">
          Party{' '}
          <small>
            {party.length}/{TEAM_MAX}
          </small>
        </span>
        <ul>
          {Array.from({ length: TEAM_MAX }, (_, i) => {
            const slot = party[i]
            if (!slot) return <li key={`none-${i}`} className="pc-storage__slot is-empty" aria-hidden="true" />
            const { p } = slot
            const isPartner = partner?.uid === p.uid
            return (
              <li key={slot.member.key} className="pc-storage__slot">
                <button
                  type="button"
                  className={`pc-storage__mon${selected === p.uid ? ' is-selected' : ''}${mode === 'deposit' ? ' is-depositable' : ''}`}
                  onClick={() => tapParty(p)}
                  aria-label={`${partnerName(p)}, Lv. ${p.level}${isPartner ? ', your partner' : ''}`}
                  data-sfx="off"
                >
                  <img src={sprite(p)} alt="" width="48" height="48" />
                  {isPartner && (
                    <span className="pc-storage__partner-mark" title="Your partner" aria-hidden="true">
                      ♥
                    </span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <p className="pc-storage__line" aria-live="polite">
        {line ??
          (box.length
            ? HINTS[mode]
            : 'Your Box is empty. Catch wild Pokémon in the Adventure — as many as you like — and they’ll wait for you here.')}
      </p>

      {chosen && mode === 'look' && (
        <div className="pc-storage__summary" ref={summaryRef}>
          <BoxPortrait p={chosen} />
          <div className="pc-storage__facts">
            <b>
              <img
                className="ball-icon"
                src={itemSprite(ballOf(chosen))}
                alt={ITEMS[ballOf(chosen)]?.name ?? 'Cherish Ball'}
                width="18"
                height="18"
              />
              {partnerName(chosen)}
              {chosen.shiny && ' ✨'}
              {chosen.gift && <span title={`Mystery Gift: ${chosen.gift}`}> 🎁</span>}
            </b>
            <span>
              Lv. {chosen.level}
              {chosen.caughtOn && ` · caught ${chosen.caughtOn}`}
            </span>
            {ribbonsOf(chosen).length > 0 && (
              <span className="caught-card__ribbons">
                {ribbonsOf(chosen).map((r) => (
                  <RibbonIcon key={r.id} id={r.id} size={20} />
                ))}
              </span>
            )}
            <div className="pc-storage__actions">
              {partner?.uid !== chosen.uid && (
                <button type="button" onClick={() => makePartner(chosen)}>
                  Make partner
                </button>
              )}
              {inParty.has(chosen.uid) ? (
                <button type="button" className="is-plain" onClick={() => deposit(chosen)}>
                  Deposit
                </button>
              ) : (
                <button
                  type="button"
                  className="is-plain"
                  onClick={() => withdraw(chosen)}
                  disabled={team.length >= TEAM_MAX}
                >
                  Withdraw
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
