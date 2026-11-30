import { useEffect, useRef, useState } from 'react'

import useTypewriter from '../../hooks/useTypewriter.js'
import { REGIONS, regionById, scanForPokemon, simulateBattle } from '../../lib/adventure.js'
import { buzzPhone } from '../../lib/buzz.js'
import { playCry } from '../../lib/cry.js'
import { loadDexStats, savedDexStats } from '../../lib/dexStats.js'
import { setBattleMusic } from '../../lib/music.js'
import { expToNext, gainExp, getPartner, hearts, partnerName } from '../../lib/partner.js'
import { artworkUrl, formatName, SPRITES } from '../../lib/pokeapi.js'
import { readPref, writePref } from '../../lib/prefs.js'
import {
  sfxBattleStart,
  sfxEncounter,
  sfxEvolveCharge,
  sfxEvolveDone,
  sfxExp,
  sfxFaint,
  sfxHit,
  sfxLevelUp,
  sfxLose,
  sfxRadar,
  sfxRun,
  sfxWin,
} from '../../lib/sfx.js'
import { loadTypeChart } from '../../lib/teamAnalysis.js'
import { typeStyle } from '../../lib/types.js'
import RegionScene from './RegionScene.jsx'

const front = (id) => `${SPRITES}/other/showdown/${id}.gif`
const back = (id) => `${SPRITES}/other/showdown/back/${id}.gif`
const TURN_MS = 1150

// The saved region (older versions saved a generation number).
function savedRegion() {
  const saved = readPref('adventureRegion', 'kanto')
  if (typeof saved === 'number') return REGIONS.find((r) => r.gens[0] === saved && !r.extra)?.id ?? 'kanto'
  return regionById(saved).id
}

function HpBar({ value }) {
  const tone = value > 50 ? 'is-good' : value > 20 ? 'is-mid' : 'is-low'
  return (
    <span className="hp-bar" aria-label={`HP ${value}%`}>
      <b>HP</b>
      <span className="hp-bar__track">
        <span className={`hp-bar__fill ${tone}`} style={{ width: `${value}%` }} />
      </span>
    </span>
  )
}

/**
 * Adventure: pick a region, scan the surroundings with Rotom's radar, meet a wild Pokémon
 * (rules in lib/adventure.js) and battle it for EXP — your partner levels up and evolves.
 */
export default function Adventure({ partner, items }) {
  const [region, setRegion] = useState(savedRegion)
  const [dexStats, setDexStats] = useState(savedDexStats)
  const [chart, setChart] = useState(null)
  const [phase, setPhase] = useState('idle') // idle | scanning | found | nothing | battle | won | lost | evolving
  const [wild, setWild] = useState(null)
  const [hp, setHp] = useState({ partner: 100, wild: 100 })
  const [hit, setHit] = useState(null) // 'partner' | 'wild' while an attack lands
  const [line, setLine] = useState({ text: '', voice: true })
  const [evolution, setEvolution] = useState(null) // { fromId, toId, from, to }
  const timers = useRef([])

  const name = partnerName(partner)
  const regionName = regionById(region).name
  const say = (text, voice = true) => setLine({ text, voice })
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))

  useEffect(() => {
    let alive = true
    loadDexStats()
      .then((data) => alive && setDexStats(data))
      .catch(() => {})
    loadTypeChart()
      .then((data) => alive && setChart(data))
      .catch(() => {})
    const pending = timers.current
    return () => {
      alive = false
      pending.forEach(clearTimeout)
    }
  }, [])

  // The region's battle music plays while you're here; the theme comes back when you leave.
  useEffect(() => {
    setBattleMusic(region)
  }, [region])
  useEffect(() => () => setBattleMusic(null), [])

  const narration = useTypewriter(
    line.text || `Bzzt! Pick a region and scan for wild Pokémon around ${name}’s level! Zzt!`,
    { speed: 22, voice: line.voice },
  )

  const ready = Boolean(dexStats && items)
  const partnerTypes = dexStats?.types[partner.id] ?? ['normal']
  const partnerStats = dexStats?.stats[partner.id] ?? [45, 49, 49, 65, 65, 45]
  const busy = phase === 'scanning' || phase === 'battle' || phase === 'evolving'

  const chooseRegion = (id) => {
    if (busy) return
    setRegion(id)
    writePref('adventureRegion', id)
    setPhase('idle')
    setWild(null)
  }

  const scan = () => {
    if (!ready || busy) return
    setPhase('scanning')
    setWild(null)
    setHp({ partner: 100, wild: 100 })
    say(`Bzzt! Scanning the area around ${regionName}… zzt… zzt…`)
    // radar pings while scanning
    for (let i = 0; i < 4; i++) later(sfxRadar, i * 600)
    later(() => {
      const found = scanForPokemon({ region, partner, items, dexStats })
      if (!found) {
        setPhase('nothing')
        say('Zzt… nothing nearby. Let’s scan again!')
        return
      }
      setWild(found)
      setPhase('found')
      sfxEncounter(found.rarity)
      later(() => playCry(found.item.id), found.rarity === 'legendary' ? 1900 : 650)
      const wildName = formatName(found.item.name)
      if (found.rarity === 'legendary') {
        buzzPhone([80, 60, 80, 60, 160])
        say(`KZZZT! My radar is going wild! A legendary ${wildName}, Lv. ${found.level}, appeared!`)
      } else if (found.rarity === 'pseudo') {
        buzzPhone([60, 50, 60])
        say(`Bzzt! A rare ${wildName}, Lv. ${found.level}! Those hardly ever show up!`)
      } else say(`A wild ${wildName}, Lv. ${found.level}, is nearby! Battle it? Zzt!`)
    }, 2400)
  }

  const run = () => {
    if (phase !== 'found') return
    setPhase('idle')
    setWild(null)
    sfxRun()
    say('Got away safely! Bzzt!')
  }

  const battle = () => {
    if (phase !== 'found' || !wild) return
    const wildName = formatName(wild.item.name)
    const result = simulateBattle({
      partner,
      partnerName: name,
      partnerTypes,
      partnerStats,
      wild,
      wildName,
      chart,
      hearts: hearts(partner.affection),
    })
    setPhase('battle')
    sfxBattleStart()
    say(`Go, ${name}!`, false)
    result.turns.forEach((turn, i) => {
      later(() => {
        say(turn.text, false)
        setHit(turn.by === 'partner' ? 'wild' : 'partner')
        setHp({ partner: turn.hpPartner, wild: turn.hpWild })
        sfxHit(turn.m)
        if (turn.faint) later(sfxFaint, 380)
        later(() => setHit(null), 450)
      }, 900 + i * TURN_MS)
    })
    const end = 900 + result.turns.length * TURN_MS + 900
    // 1. win / lose
    later(() => {
      if (result.won) {
        setPhase('won')
        sfxWin()
        later(() => playCry(partner.id), 900)
        say(`The wild ${wildName} fainted! ${name} won! Bzzt!`)
      } else {
        setPhase('lost')
        sfxLose()
        say(`${name} fainted… Zzt. Don’t worry, it still learned something!`)
      }
    }, end)
    // 2. EXP (the bar fills with a sweep), level up
    later(() => {
      const before = partner
      const gained = gainExp(result.exp)
      sfxExp(0.9)
      const grew = gained.levelsGained ? ` ${name} grew to Lv. ${gained.level}!` : ''
      say(`${name} gained ${result.exp} EXP.${grew}${result.won ? '' : ' Rest up and try again!'}`)
      if (gained.levelsGained) later(sfxLevelUp, 950)
      // 3. evolution
      if (gained.evolved) {
        later(() => {
          setPhase('evolving')
          setEvolution({ fromId: before.id, from: gained.evolved.from, to: gained.evolved.to })
          say(`What? ${name} is evolving! Bzzt-bzzt!`)
          buzzPhone([60, 60, 60, 60, 200])
          sfxEvolveCharge(3.4)
        }, 2600)
        later(() => {
          sfxEvolveDone()
          setEvolution((e) => e && { ...e, done: true })
          later(() => playCry(getPartner()?.id ?? before.id), 1300)
          say(`Congratulations! ${name} evolved into ${gained.evolved.to}! KZZZT!`)
        }, 6100)
        later(() => {
          setPhase('idle')
          setEvolution(null)
          setWild(null)
        }, 9800)
      }
    }, end + 2300)
  }

  const expNeed = expToNext(partner.level)
  const showWild = wild && phase !== 'idle' && phase !== 'scanning' && phase !== 'nothing' && phase !== 'evolving'

  return (
    <div className="adventure">
      <div className="gen-filter adventure-regions" role="group" aria-label="Region">
        {REGIONS.map((r) => (
          <button
            key={r.id}
            type="button"
            className="gen-chip"
            aria-pressed={region === r.id}
            onClick={() => chooseRegion(r.id)}
            disabled={busy}
          >
            {r.name}
          </button>
        ))}
      </div>

      {/* The field: wild Pokémon top-right, your partner (from behind) bottom-left */}
      <div className={`field is-${phase}`}>
        <span className="field__region">{regionName}</span>

        <RegionScene region={region} />

        {phase === 'scanning' && (
          <span className="radar" aria-hidden="true">
            <span className="radar__sweep" />
            <span className="radar__ring" />
            <span className="radar__ring" />
          </span>
        )}

        {showWild && (
          <>
            <div className="field__box field__box--wild">
              <span className="field__name">
                {formatName(wild.item.name)}
                {wild.rarity !== 'normal' && <span className="field__rare">{wild.rarity === 'legendary' ? '★ Legendary' : '★ Rare'}</span>}
              </span>
              <span className="field__lv">Lv. {wild.level}</span>
              <span className="field__types">
                {wild.types.map((t) => (
                  <span key={t} className="dex-card__type" style={typeStyle(t)}>
                    {t}
                  </span>
                ))}
              </span>
              <HpBar value={hp.wild} />
            </div>
            <img
              key={wild.item.id}
              className={`field__wild${hit === 'wild' ? ' is-hit' : ''}${hp.wild === 0 ? ' is-fainted' : ''}`}
              src={front(wild.item.id)}
              alt={formatName(wild.item.name)}
              crossOrigin="anonymous"
              onError={(event) => {
                if (!event.currentTarget.src.endsWith('.png')) event.currentTarget.src = artworkUrl(wild.item.id)
              }}
            />
          </>
        )}

        {phase === 'evolving' && evolution ? (
          <div className={`evolve${evolution.done ? ' is-done' : ''}`} aria-live="polite">
            <img src={front(evolution.done ? partner.id : evolution.fromId)} alt="" crossOrigin="anonymous" />
          </div>
        ) : (
          <img
            key={partner.id}
            className={`field__partner${hit === 'partner' ? ' is-hit' : ''}${hp.partner === 0 ? ' is-fainted' : ''}`}
            src={back(partner.id)}
            alt={name}
            crossOrigin="anonymous"
            onError={(event) => {
              // no back sprite: use the front one
              if (event.currentTarget.src.includes('/back/')) event.currentTarget.src = front(partner.id)
            }}
          />
        )}

        <div className="field__box field__box--partner">
          <span className="field__name">{name}</span>
          <span className="field__lv">Lv. {partner.level}</span>
          <HpBar value={hp.partner} />
          <span className="exp-bar" aria-label={`EXP ${partner.exp} of ${expNeed}`}>
            <b>EXP</b>
            <span className="exp-bar__track">
              <span style={{ width: `${Math.min(100, (partner.exp / expNeed) * 100)}%` }} />
            </span>
          </span>
        </div>
      </div>

      <p className="adventure__line" aria-live="polite" onClick={narration.skip}>
        {narration.shown}
      </p>

      <div className="adventure__actions">
        {phase === 'found' ? (
          <>
            <button type="button" className="adventure__go" onClick={battle} data-sfx="off">
              Battle!
            </button>
            <button type="button" className="adventure__run" onClick={run}>
              Run
            </button>
          </>
        ) : (
          <button type="button" className="adventure__go" onClick={scan} disabled={!ready || busy} data-sfx="off">
            {phase === 'scanning' ? 'Scanning…' : busy ? '…' : phase === 'idle' ? 'Scan surroundings' : 'Scan again'}
          </button>
        )}
      </div>
      {!ready && <p className="adventure__wait">Loading Pokémon data…</p>}
    </div>
  )
}
