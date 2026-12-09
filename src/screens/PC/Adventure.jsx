import { useEffect, useRef, useState } from 'react'

import useBag from '../../hooks/useBag.js'
import useBox from '../../hooks/useBox.js'
import useDexProgress from '../../hooks/useDexProgress.js'
import useTimeOfDay from '../../hooks/useTimeOfDay.js'
import usePartnerMoves from '../../hooks/usePartnerMoves.js'
import useTypewriter from '../../hooks/useTypewriter.js'
import { encounterPool, REGIONS, regionById, scanForPokemon } from '../../lib/adventure.js'
import { regionalFormOf } from '../../lib/dexStats.js'
import DexNavScan from './DexNavScan.jsx'
import WorldMap from './WorldMap.jsx'
import TrainerSprite from '../../components/TrainerSprite.jsx'
import BadgeIcon from '../../components/BadgeIcon.jsx'
import '../../components/League.css'
import RegionMap from './RegionMap.jsx'
import RibbonIcon from '../../components/RibbonIcon.jsx'
import { championRibbon, markFor } from '../../lib/ribbons.js'
import { legendRegion, legendToCatch, roamRegion } from '../../lib/legendCatch.js'
import { readChoice, readMatch, sendChoice, takeLive, useFriends, writeMatch } from '../../lib/friends.js'
import { cloudUid } from '../../lib/cloud.js'
import { BOTTLE_CAP, TICKET, TICKETS_PER_GYM } from '../../lib/training.js'
import { trainerArt } from '../../lib/trainerProfile.js'
import {
  advanceElite,
  enterLeague,
  leagueRunOf,
  leagueStep,
  championsOf,
  crownChampion,
  earnBadge,
  leagueOf,
  leaguePrize,
  leaderOf,
  makeLeader,
  passGate,
  beatRematchGym,
  holdsTitle,
  loseTitle,
  nextRematchGym,
  progressOf,
  rematchLeagueOpen,
  rematchOn,
  resetElite,
  useLeague,
} from '../../lib/league.js'
import { calmNoble, catchNoble, makeNoble, NOBLE_HP, NOBLES, useNobles } from '../../lib/nobles.js'
import { tmOf } from '../../lib/tms.js'
import {
  arceusLook,
  makeArceusTrial,
  makeArceusWild,
  ORIGIN_FINAL_HP,
  ORIGIN_PRIZE,
  originOpen,
  PLATES,
  plateTypeOf,
  withJudgment,
} from '../../lib/origin.js'
import { isRoamKey, makeRoamer, ROAM_CHANCE, ROAM_HP, roamersIn } from '../../lib/roamers.js'
import {
  hearTrials,
  makeTrial,
  makeTrialWild,
  TRIAL_FINAL_HP,
  TRIAL_PRIZE,
  TRIALS,
  trialFrenzied,
  trialHeard,
  trialOpen,
  trialsAfter,
  trialsIn,
  useHeardTrials,
} from '../../lib/trials.js'
import { recordLeaderWin } from '../../lib/leaderDex.js'
import { leaderLine } from '../../lib/leaderQuotes.js'
import VersusScene from '../../components/VersusScene.jsx'
import { HallOfFameScene } from '../../components/HallOfFame.jsx'
import { makeTrainer, trainerPrize } from '../../lib/trainers.js'
import { memberOwned } from '../../lib/team.js'
import useTeam from '../../hooks/useTeam.js'
import { BALL_IDS, ballBonus, ballWorksIn, caughtAffection, ORIGIN_BALL } from '../../lib/balls.js'
import { battlePrize, countOf, formatMoney, ITEMS, itemSprite, maybePartnerFind, receive, spendItem, TERA_ORB, consumeHeld } from '../../lib/bag.js'
import { ableIn, battleExp, carryOver, createBattle, effectiveness, enterBattle, flipBattle, flipEvent, hpPct, LEGEND_TRAINING, maxOut, maxZMove, PLUS_BOOST, PVP_LEVEL, resolveTurn, teamCondition, teraShift, zCrystalOf } from '../../lib/battle.js'
import { gmaxOf, maxMoveOf } from '../../lib/gmax.js'
import { masteryFits } from '../../lib/mastery.js'
import { stabOf, TERA_COLORS, teraMove, teraName, TERAPAGOS, TERAPAGOS_STELLAR, TERAPAGOS_TERASTAL } from '../../lib/tera.js'
import { heldIds, isExperimentchu, MAX_AFFECTION, megaFits, OGERPON, ZYGARDE, zFits, zMatches, zMoveFor } from '../../lib/held.js'
import { moveStyle } from '../../lib/moveFx.js'
import { abilityAt, abilityList, abilityName, abilityOf, wildAbilitySlot } from '../../lib/abilities.js'
import { caughtExactly, markSeen } from '../../lib/dexProgress.js'
import { nextEvolution, timeOfDay, withForm } from '../../lib/evolution.js'
import { buzzPhone, rumblePhone } from '../../lib/buzz.js'
import { playCry, playPokemonCry } from '../../lib/cry.js'
import { loadDexStats, savedDexStats } from '../../lib/dexStats.js'
import { loadHeights, savedHeights } from '../../lib/heights.js'
import { basicMoves, learnOnLevelUp, loadMoves, movesAt, pickEggMove } from '../../lib/moves.js'
import { setBattleMusic, setLeagueMusic, setLegendaryMusic } from '../../lib/music.js'
import {
  battleEmotion,
  battleMods,
  expToNext,
  finishRest,
  gainExp,
  gainExpOwned,
  findOwned,
  getPartner,
  isResting,
  MOODS,
  partnerName,
  ballOf,
  restLeft,
  restSeconds,
  addCaught,
  awardRibbon,
  setPartnerMoves,
  updateOwned,
  startRest,
  starterType,
} from '../../lib/partner.js'
import { artworkUrl, formatName, SPRITES, battleSprite } from '../../lib/pokeapi.js'
import RotomNews from '../../components/RotomNews.jsx'
import { readPref, writePref } from '../../lib/prefs.js'
import {
  sfxBattleStart,
  sfxEncounter,
  sfxEvolveCharge,
  sfxEvolveDone,
  sfxExp,
  sfxFaint,
  sfxGrumble,
  sfxHeal,
  sfxHit,
  sfxBallShake,
  sfxBreakFree,
  sfxCaught,
  sfxThrow,
  sfxSendOut,
  sfxMove,
  sfxZMove,
  sfxZPower,
  sfxLearn,
  sfxMegaEvolve,
  sfxBattleBond,
  sfxGigantamax,
  sfxTerastallize,
  sfxStyle,
  sfxStatus,
  sfxAbility,
  sfxFly,
  sfxTab,
  sfxPlus,
  sfxGmaxEnd,
  sfxMaxMove,
  sfxShiny,
  sfxLevelUp,
  sfxLose,
  sfxRadar,
  sfxRun,
  sfxStat,
  sfxWin,
  sfxVersus,
  sfxShatter,
} from '../../lib/sfx.js'
import { loadTypeChart } from '../../lib/teamAnalysis.js'
import { typeStyle } from '../../lib/types.js'
import CategoryIcon from '../../components/CategoryIcon.jsx'
import MegaEvolveEffect, { MEGA_BURST, MEGA_DURATION } from '../../components/MegaEvolveEffect.jsx'
import MoveEffect from '../../components/MoveEffect.jsx'
import TeraIcon from '../../components/TeraIcon.jsx'
import TeraEffect, { TeraAura, TERA_BURST, TERA_DURATION } from '../../components/TeraEffect.jsx'
import GigantamaxEffect, { DynamaxSky, GMAX_BURST, GMAX_DURATION, GMAX_END_DURATION } from '../../components/GigantamaxEffect.jsx'
import GMaxMoveEffect, { MAX_LENGTH, MAX_STRIKE } from '../../components/GMaxMoveEffect.jsx'
import BattleBondEffect, { BOND_BURST, BOND_DURATION } from '../../components/BattleBondEffect.jsx'
import ShinySparkles from '../../components/ShinySparkles.jsx'
import SendOutEffect, { TrainerStanding } from '../../components/SendOutEffect.jsx'
import LeaveNotice from '../../components/LeaveNotice.jsx'
import { leaveAnyway, setLeaveGuard } from '../../hooks/useHashRoute.js'
import { bestStat, bumpStat } from '../../lib/trainerStats.js'
import StatusEffects from '../../components/StatusEffects.jsx'
import { STATUS_LABEL } from '../../lib/conditions.js'
import ZMoveEffect from '../../components/ZMoveEffect.jsx'
import RegionScene from './RegionScene.jsx'

const front = (id, shiny = false) => battleSprite(id, { shiny })
const back = (id, shiny = false) => battleSprite(id, { shiny, back: true })
// how rare shiny wild Pokémon are
const SHINY_ODDS = 1 / 256
// the Shiny Charm (complete the Pokédex): shiny Pokémon three times as often
const DEX_TOTAL = 1025
const SHINY_CHARM_BOOST = 3

// The DexNav chain: every wild Pokémon you defeat or catch in a row (in one region, with one
// partner) adds to it; running away, losing, or changing region or partner breaks it. A longer chain makes shiny Pokémon (up to ×5 at 40), hidden abilities and
// egg moves likelier, and keeps stat boosts from Moxie-like abilities between battles.
const NO_CHAIN = { region: null, partner: null, count: 0, boosts: {} }
const chainShiny = (count) => 1 + Math.min(count, 40) / 10
const chainHidden = (count) => Math.min(0.3, 0.05 + count * 0.01)
const chainEgg = (count) => Math.min(0.4, 0.1 + count * 0.01)
const STAT_LABEL = { attack: 'Atk', defense: 'Def', 'special-attack': 'Sp. Atk', 'special-defense': 'Sp. Def', speed: 'Speed' }
// Battle Bond: the form it becomes (Ash-Greninja, PokéAPI's greninja-ash)
const ASH_GRENINJA = 10117
// how long each battle message stays up: long enough to read it
const eventMs = (text) => Math.max(1150, 450 + text.length * 24)
const CHANSEY = 113
const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

// The saved region (older versions saved a generation number).
function savedRegion() {
  const saved = readPref('adventureRegion', 'kanto')
  if (typeof saved === 'number') return REGIONS.find((r) => r.gens?.[0] === saved && !r.dex)?.id ?? 'kanto'
  return regionById(saved).id
}

// Battle sprites are sized by the Pokémon's real height (PokéAPI): 70px per metre, so sizes are
// true to each other — Pidgey (0.3 m) is small, Charizard (1.7 m) big, Onix (8.8 m) huge (capped
// to fit). Tiny ones still show at least 20px. Yours is closer to the camera, so 1.35× bigger.
const PX_PER_METRE = 70
function spriteHeight(heights, id, near) {
  const dm = heights?.[id]
  if (!dm) return null
  const px = Math.max(20, (dm / 10) * PX_PER_METRE) * (near ? 1.35 : 1)
  return Math.round(Math.min(near ? 240 : 160, px))
}
// Gigantamaxed: huge (cut off at the field's edges, like in the games)
const GIANT_STYLE = { height: '250px', width: 'auto', scale: 1 }
const sizeStyle = (height) => (height ? { height: `${height}px`, width: 'auto', scale: 1 } : undefined)
// a still pixel sprite (no animated one: Terapagos, Ogerpon, the Iron Paradoxes…) is drawn in its
// own 96 px box, already to scale with the others — so the box gets one fixed size (yours, nearer,
// bigger) instead of the size by height that fits a tightly cropped animated sprite
const stillSize = (height, still, near = false) => (still ? (near ? 170 : 130) : height)

// a Z-Move strikes this long after it starts (its sound and animation build up first)
const Z_STRIKE = 1100
// a signature Z-Move (10,000,000 Volt Thunderbolt) builds up longer: when it strikes, how long it plays
const SIGNATURE_Z = { pikashunium: { strike: 1900, length: 3000 } }
const zStrikeAt = (event) => SIGNATURE_Z[event.zEffect]?.strike ?? Z_STRIKE

// a cry (a form's own, else its species'), e.g. a Mega form's
const cry = (id, fallbackId, options) =>
  playCry(id, undefined, options).then((ok) => ok || id === fallbackId || playCry(fallbackId, undefined, options))

// a random roll (kept out of render)
const roll = () => Math.random()
// (a live battle: waiting more than a minute for your friend)
const nowMs = () => Date.now()
const waitedLong = (since) => nowMs() - since > 60_000

// Can your partner use a Z-Move with this move / at all, or Mega Evolve, right now?
// (holding several items, it can do several at once: a Z-Move, Strong / Agile Style or
// Terastallizing while Mega Evolved or Gigantamaxed — but Mega Evolution and Gigantamax don't mix,
// except for Experimentchu, which stacks everything)
// (a live battle with a friend: each gimmick once per battle in all — fight.used.partner)
const canZ = (fight, move) => Boolean(fight) && !fight.me.zUsed && !fight.used?.partner?.z && zMatches(zCrystalOf(fight.me), move) && move.ppLeft > 0
const hasZ = (fight) => fight.me.moves.some((m) => canZ(fight, m))
const canMega = (fight) =>
  fight.me.megas.length > 0 &&
  !fight.me.megaUsed &&
  !fight.used?.partner?.mega &&
  (fight.me.stackAll || (!fight.me.dynamax && !fight.me.gmaxUsed))
// Gigantamax: holding Max Soup, with a Gigantamax form, once per battle
// Terastallize: holding a Tera Shard, once per battle
// Strong / Agile Style: holding the Seed of Mastery (a Hisuian Pokémon)
const canStyle = (fight) => Boolean(fight.me.mastery) && !fight.me.agileBonus
const canTera = (fight) => Boolean(fight.me.tera) && !fight.me.teraUsed && !fight.used?.partner?.tera
const canGmax = (fight) =>
  Boolean(fight.me.gmax) && !fight.me.gmaxUsed && !fight.used?.partner?.gmax && !fight.me.dynamax && (fight.me.stackAll || !fight.me.megaUsed)

// a status condition on the HP box: BRN, PSN, PAR, SLP, FRZ
// An ability at work: its name slides out by the Pokémon's HP box, like in the games
function AbilityPopup({ who, name, side }) {
  return (
    <span className={`ability-popup ability-popup--${side}`} role="status">
      <span className="ability-popup__who">{who}’s</span>
      <b className="ability-popup__name">{name}</b>
    </span>
  )
}

// a Trainer battle's Poké Balls: one per Pokémon in the party (grey once it has fainted)
// (each shows the Poké Ball it was caught in — a Trainer's: its own kind of ball)
function PartyBalls({ party }) {
  // (Arceus's 18 forms aren't in balls: a gem for each form, in its type's color — dark once beaten)
  if (party.length > 6)
    return (
      <span className="party-forms" aria-label={`${party.filter((f) => f.hp > 0).length} of ${party.length} forms left`}>
        {party.map((f, i) => (
          <span
            key={i}
            className={`party-form${f.hp <= 0 ? ' is-out' : ''}`}
            style={typeStyle(f.types?.[0] ?? 'normal')}
            title={`${f.display?.name ?? f.species ?? 'Arceus'}${f.hp <= 0 ? ' — beaten' : ''}`}
          />
        ))}
        <small>
          {party.filter((f) => f.hp > 0).length}/{party.length}
        </small>
      </span>
    )
  return (
    <span className="party-balls" aria-label={`${party.filter((f) => f.hp > 0).length} of ${party.length} Pokémon left`}>
      {party.map((f, i) => (
        <img
          key={i}
          className={`party-ball-icon${f.hp <= 0 ? ' is-out' : ''}`}
          src={itemSprite(f.display?.ball ?? 'poke-ball')}
          alt=""
          width="16"
          height="16"
        />
      ))}
    </span>
  )
}


// Armored Mewtwo's armor shattering: a white flash and grey armor shards bursting from the foe
const SHARDS = Array.from({ length: 16 }, (_, i) => {
  const angle = (i / 16) * Math.PI * 2 + (i % 3) * 0.3
  const far = 70 + ((i * 37) % 60)
  return { dx: Math.cos(angle) * far, dy: Math.sin(angle) * far * 0.8 + 30, r: (i * 97) % 360, s: 10 + ((i * 13) % 12) }
})
function ArmorShatter() {
  return (
    <div className="armor-shatter" aria-hidden="true">
      <div className="armor-shatter__flash" />
      {SHARDS.map((sh, i) => (
        <i
          key={i}
          style={{ '--dx': `${sh.dx}px`, '--dy': `${sh.dy}px`, '--r': `${sh.r}deg`, width: sh.s, height: sh.s }}
        />
      ))}
    </div>
  )
}

// A legendary or mythical Pokémon to battle (roaming, a trial's, Arceus — not the Nobles): it gets
// "The Legend Awakens"
const legendEncounter = (w) => Boolean(w) && w.rarity === 'legendary' && typeof w.noble !== 'number'

// A Pokémon's types under its name in battle (Stellar: the Stellar Tera type's rainbow)
function TypeChips({ types }) {
  return (
    <span className="field__types">
      {types.map((t) => (
        <span
          key={t}
          className={`dex-card__type${t === 'stellar' ? ' is-stellar' : ''}`}
          style={t === 'stellar' ? undefined : typeStyle(t)}
        >
          {t}
        </span>
      ))}
    </span>
  )
}

function StatusBadge({ status }) {
  return (
    <span className={`status-badge is-${status}`} title={status === 'tox' ? 'Badly poisoned' : undefined}>
      {STATUS_LABEL[status]}
    </span>
  )
}

// official artwork (facing you), for the style cut-in
const artwork = (id, shiny = false) => `${SPRITES}/other/official-artwork/${shiny ? 'shiny/' : ''}${id}.png`
const STYLE_CUT_IN = 1700
const VERSUS_LENGTH = 2600 // the VS scene before a League battle
const CELL_CHANCE = 0.25 // a scan in Kalos finds Zygarde Cells this often
// how long an ability's pop-up shows
const ABILITY_POPUP = 1500

/**
 * The Strong / Agile Style cut-in (like Legends: Arceus): the field goes dark, an ink-brush band
 * sweeps across with your partner's face turned to you and the style's name — all in an old-film
 * look (sepia, grain, flicker, scratches, vignette). Strong slams down in red with impact lines;
 * Agile whips in from the side in blue with speed lines and afterimages.
 */
function StyleCutIn({ style, art, fallback, name }) {
  return (
    <div className={`style-cutin is-${style}`} aria-hidden="true">
      <div className="style-cutin__band">
        <div className="style-cutin__lines" />
        <div className="style-cutin__face">
          {style === 'agile' && <img className="style-cutin__ghost" src={art} alt="" />}
          <img
            src={art}
            alt=""
            onError={(event) => {
              if (event.currentTarget.src !== fallback) event.currentTarget.src = fallback
            }}
          />
        </div>
        <div className="style-cutin__text">
          <small>{name}</small>
          <b>{style === 'strong' ? 'Strong' : 'Agile'}</b>
          <b>Style</b>
        </div>
      </div>
      <div className="style-cutin__film" />
    </div>
  )
}

// Strong Style: a fist with impact lines; Agile Style: a swift wing with speed lines
function StyleIcon({ style }) {
  return style === 'strong' ? (
    <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M9 13c0-2 1.5-3 3-3h9c2.5 0 4 1.5 4 4v6c0 4-3 7-7 7h-3c-3.5 0-6-2.5-6-6z" fill="#ffd2a8" stroke="#3b0a10" strokeWidth="2" />
      <path d="M12 10v5M16 10v5M20 10v5M9 18h7" stroke="#3b0a10" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M4 6l3 3M16 2v4M27 5l-3 3" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  ) : (
    <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M8 24c6-1 13-6 18-17-7 3-11 4-15 9-2 2.5-3 5-3 8z" fill="#d6f4ff" stroke="#0b3a5a" strokeWidth="2" strokeLinejoin="round" />
      <path d="M12 21c3-3 7-7 10-11" stroke="#0b3a5a" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M2 14h6M3 19h5M5 9h5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

// Tera Shift (Terapagos's ability): its Terastal Form when a battle starts. { id, name, stats } or null.
// Held items that change a Pokémon's form as a battle starts: [species, form, form name, how it's said]
// a legendary striking on your side (Eternatus's trial): it dashes in, hits at ALLY_STRIKE ms, gone by ALLY_LENGTH
const ALLY_STRIKE = 900
const ALLY_LENGTH = 1900

const FORM_ITEMS = {
  'adamant-crystal': [483, 10245, 'Origin Forme', 'Dialga’s Adamant Crystal shines! Dialga changed into its Origin Forme!'],
  'lustrous-globe': [484, 10246, 'Origin Forme', 'Palkia’s Lustrous Globe shines! Palkia changed into its Origin Forme!'],
  gracidea: [492, 10006, 'Sky Forme', 'The Gracidea blooms! Shaymin changed into its Sky Forme!'],
  'griseous-core': [487, 10007, 'Origin Forme', 'Giratina’s Griseous Core shines! Giratina changed into its Origin Forme!'],
  'rusted-sword': [888, 10188, 'Crowned Sword', 'Zacian’s Rusted Sword gleams! Zacian changed into its Crowned Sword form!'],
  'rusted-shield': [889, 10189, 'Crowned Shield', 'Zamazenta’s Rusted Shield gleams! Zamazenta changed into its Crowned Shield form!'],
}
function shiftOf(partner, dexStats) {
  // a form-changing held item (Dialga's Adamant Crystal, Palkia's Lustrous Globe, Shaymin's Gracidea)
  for (const id of heldIds(partner)) {
    const change = FORM_ITEMS[id]
    if (!change || change[0] !== partner.id || partner.form) continue
    const [, form, name, text] = change
    const stats = dexStats?.stats[form]
    if (stats) return { id: form, name, stats, types: dexStats.types[form] ?? null, text, item: id }
  }
  if (partner.id !== TERAPAGOS || abilityOf(dexStats, partner)?.name !== 'tera-shift') return null
  const stats = dexStats?.stats[TERAPAGOS_TERASTAL]
  return stats ? { id: TERAPAGOS_TERASTAL, name: 'Terastal Form', stats } : null
}

// Terastallization: holding a Tera Shard, its Tera Type (Terapagos Terastallizes into its Stellar
// Form, with that form's stats). { type, formId, stats } or null.
function teraOf(partner, item, dexStats) {
  if (item?.kind !== 'tera') return null
  if (partner.id === TERAPAGOS) {
    // Terapagos's Tera Type is locked to Stellar: other shards do nothing for it
    if (item.teraType !== 'stellar') return null
    return { type: 'stellar', formId: TERAPAGOS_STELLAR, stats: dexStats?.stats[TERAPAGOS_STELLAR] ?? null }
  }
  return { type: item.teraType, formId: null, stats: null }
}

// Battle Bond: a Greninja with the Battle Bond ability becomes Ash-Greninja the first time it
// takes damage in a battle (and goes back to normal after).
// { id, name, stats } or null.
function bondOf(partner, dexStats) {
  if (partner.id !== 658 || abilityOf(dexStats, partner)?.name !== 'battle-bond') return null
  const stats = dexStats?.stats[ASH_GRENINJA]
  return stats ? { id: ASH_GRENINJA, name: 'Ash-Greninja', stats } : null
}

// The Mega Evolution your partner can do in battle: when it holds its own Mega Stone (and isn't
// a regional form). { id, name, types, stats } or null.
function megasOf(partner, items, dexStats) {
  return items
    .filter((item) => megaFits(item, partner))
    .map((item) => {
      const types = dexStats?.types[item.megaForm]
      const stats = dexStats?.stats[item.megaForm]
      if (!types || !stats) return null
      const variant = item.name.match(/ ([XYZ])$/)?.[1]
      const base = partner.species.replace(/^Mega /, '')
      return {
        id: item.megaForm,
        name: `Mega ${base}${variant ? ` ${variant}` : ''}`,
        variant,
        types,
        stats,
        ability: dexStats.abilities?.[item.megaForm]?.[0] ?? null,
        stone: item.id,
        stoneName: item.name,
      }
    })
    .filter(Boolean)
}

// A promise's value, or null if it takes longer than `ms`.
const within = (promise, ms) => Promise.race([promise, new Promise((resolve) => setTimeout(() => resolve(null), ms))])

// the medicine you can use in battle
const HEALS = Object.keys(ITEMS).filter((id) => ITEMS[id].kind === 'heal') // (Potions, drinks, Max Potion, Full Restore)
const REVIVES = ['revive', 'max-revive']
const CURE_ITEMS = ['full-heal', 'antidote', 'paralyze-heal', 'awakening', 'burn-heal', 'ice-heal']
// (the balls that work here: Hisui's own in Hisui, every other ball everywhere else — lib/balls.js)
const ballsFor = (region) => BALL_IDS.filter((id) => ballWorksIn(id, region))

// a hint on each move button: how well it works on the wild Pokémon
// (on every attacking move: Super effective / Effective / Not very effective / No effect)
const EFFECT_HINT = (m, move) => {
  if (move && (move.category === 'status' || !move.power)) return null
  if (m === 0) return ['✕ No effect', 'is-none', 'No effect']
  if (m >= 4) return ['▲ Super effective ×4', 'is-super', 'Super effective, four times the damage']
  if (m >= 2) return ['▲ Super effective', 'is-super', 'Super effective']
  if (m <= 0.25) return ['▼ Not very effective ×¼', 'is-weak', 'Not very effective, a quarter of the damage']
  if (m < 1) return ['▼ Not very effective', 'is-weak', 'Not very effective']
  return ['Effective', 'is-normal', 'Effective']
}

// A move at a glance: name, type, power / status, PP
function MoveCard({ move, isNew = false }) {
  return (
    <span className={`move-card${isNew ? ' is-new' : ''}`} style={typeStyle(move.type)}>
      <b>
        <CategoryIcon category={move.category} size={15} /> {move.name}
      </b>
      <small>
        {move.type} · {move.category === 'status' ? 'Status' : `${move.category === 'special' ? 'Special' : 'Physical'} · Pow ${move.power}`}
        {move.accuracy ? ` · Acc ${move.accuracy}` : ''} · PP {move.pp}
      </small>
    </span>
  )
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
export default function Adventure({ partner, items, trainerName = 'You', gender = 'male' }) {
  const [region, setRegion] = useState(savedRegion)
  const [dexStats, setDexStats] = useState(savedDexStats)
  const [chart, setChart] = useState(null)
  const [phase, setPhase] = useState('idle') // idle | scanning | found | nothing | battle | won | lost | evolving
  const [wild, setWild] = useState(null)
  const [hp, setHp] = useState({ partner: 100, wild: 100 })
  const [hit, setHit] = useState(null) // 'partner' | 'wild' while an attack lands
  const [line, setLine] = useState({ text: '', voice: true })
  const [evolution, setEvolution] = useState(null) // { fromId, toId, from, to }
  const [fight, setFight] = useState(null) // the battle (lib/battle.js) while it lasts
  const [acting, setActing] = useState(false) // a turn is playing out
  const [statFx, setStatFx] = useState(null) // { on: 'partner' | 'wild', up }
  const [bagOpen, setBagOpen] = useState(false)
  // who's shown on the field while an evolution hasn't been revealed yet (no spoilers)
  const [shown, setShown] = useState(null) // { id, name } — (a Trainer battle: your Pokémon out now, + level, shiny, speciesId)
  // Trainers: the one you're facing, others the DexNav spotted, and how the Trainer's Pokémon look
  const [trainer, setTrainer] = useState(null)
  // what a Gym Leader / the Elite Four / a Champion says: a speech bubble beside them on the field
  // ({ text, cls, art, name, after } — after: said once you've beaten them)
  const [speech, setSpeech] = useState(null)
  const league = useLeague() // your Badges and League progress, region by region
  const [badgeFx, setBadgeFx] = useState(null) // a Badge just won: { type, index, crystal, name }
  const [versus, setVersus] = useState(null) // the VS scene before a League battle: { key, leader }
  const nobles = useNobles() // Hisui's Noble Pokémon: calmed / caught
  // a calmed Noble (or Arceus) waiting to be caught
  // (here: Hisui's Nobles and Arceus; a legendary trial in its own region)
  const calmedTrial =
    trialsIn(region).find((id) => nobles[id] === 'calmed') ??
    Object.keys(nobles).find((key) => isRoamKey(key) && nobles[key] === 'calmed' && roamRegion(key) === region) ??
    null
  const calmedNoble = calmedTrial
    ? calmedTrial
    : region !== 'hisui'
      ? -1
      : nobles.origin === 'calmed'
        ? 'origin'
        : NOBLES.findIndex((_, i) => nobles[i] === 'calmed')
  // a calmed legendary's (or Noble's) name, by its key
  const calmName = (key) =>
    key === 'origin'
      ? 'Arceus'
      : TRIALS[key]
        ? TRIALS[key].name
        : isRoamKey(key)
          ? formatName(items?.find((i) => i.id === Number(key.slice(5)))?.name ?? 'the legendary')
          : (NOBLES[key]?.name ?? 'It')
  const [armorFx, setArmorFx] = useState(null) // Armored Mewtwo's armor shattering (a key)
  const [hallFx, setHallFx] = useState(null) // you're the Champion: the Hall of Fame scene { region, team, ribbon, beat }
  const [nearby, setNearby] = useState([])
  const [partyOpen, setPartyOpen] = useState(false)
  const [wildLook, setWildLook] = useState(null) // a Trainer's Pokémon's Mega form
  const [wildGiant, setWildGiant] = useState(false)
  const [wildTera, setWildTera] = useState(null)
  const team = useTeam()
  // the Pokémon fighting now (your partner — or, in a Trainer battle, the team member out) and
  // its Mega form: read when an effect plays (they change during a turn)
  const activeRef = useRef(null)
  const megaRef = useRef(null)
  const lastBall = useRef('poke-ball') // the Poké Ball last thrown (a caught Pokémon keeps it)
  // Mega Evolution / Z-Move: armed for your next move; the Mega's sprite once it happens
  const [megaArmed, setMegaArmed] = useState(null) // which Mega Evolution is on (its index: Mega X / Y), or null
  const [gmaxArmed, setGmaxArmed] = useState(false)
  const [teraArmed, setTeraArmed] = useState(false)
  const [styleArmed, setStyleArmed] = useState(null) // 'strong' / 'agile' for the next move
  const [cond, setCond] = useState({ partner: null, wild: null }) // status conditions shown
  const [statusFx, setStatusFx] = useState(null) // a status burst: { on, kind, key }
  const [abilityFx, setAbilityFx] = useState(null) // an ability's pop-up: { on, name, key }
  const [dexNav, setDexNav] = useState(null) // scanning: { key, critters, target, path } (DexNavScan)
  // the world map: pick a region to travel to (open when you arrive in the Adventure)
  const [mapShown, setMapOpen] = useState(true)
  // Rotom's legendary news, in its pop-up (like Ask Rotom): { text, tag, title, sub, art, silhouette, go, pick }
  // (a queue: one at a time — e.g. "caught!", then what that opened up)
  // where the last encounter came from: 'scan' (the DexNav) or 'map' (a Gym, the League, a Noble, a
  // legendary) — "Scan again" is only for the DexNav; after the others it's back to the map
  const [lastFrom, setLastFrom] = useState('scan')
  const [broadcasts, setBroadcasts] = useState([])
  const broadcast = broadcasts[0] ?? null
  const [teleportFx, setTeleportFx] = useState(null) // Rotom teleporting you to the World Map (a key)
  const [mapFocus, setMapFocus] = useState(null) // (the place on the region map Rotom's news showed you)
  const [regionShown, setRegionOpen] = useState(false) // the region's own map (its Gyms and the League)
  const [chainState, setChainState] = useState(() => readPref('dexnavChain', NO_CHAIN))
  const [plusFx, setPlusFx] = useState(null) // a Plus Move's burst (a key)
  const [styleFx, setStyleFx] = useState(null) // the style banner and aura this turn: { style, key }
  const [teraFx, setTeraFx] = useState(null) // the Terastallization scene: { key, type }
  const [teraOn, setTeraOn] = useState(null) // its Tera Type while Terastallized
  // a sprite with no animated version shows a still picture: it gets a gentle idle motion
  const [still, setStill] = useState({ wild: false, partner: false })
  const onSprite = (who) => (event) => {
    const isStill = !event.currentTarget.src.endsWith('.gif')
    setStill((s) => (s[who] === isStill ? s : { ...s, [who]: isStill }))
  }
  const [zArmed, setZArmed] = useState(false)
  const [megaLook, setMegaLook] = useState(null)
  const [zFlash, setZFlash] = useState(null)
  const [megaFx, setMegaFx] = useState(null) // the Mega Evolution scene playing (a key)
  const [bondFx, setBondFx] = useState(null) // the Battle Bond scene playing (a key)
  const [gmaxFx, setGmaxFx] = useState(null) // the Gigantamax scene: { key, ending }
  const [allyFx, setAllyFx] = useState(null) // a legendary striking on your side (Zacian, Zamazenta): { id, key }
  const [giant, setGiant] = useState(false) // your partner is Gigantamaxed (shown huge)
  // Experimentchu enters the battle: its warning bubble (a key), once per battle
  const [expIntro, setExpIntro] = useState(null)
  const expShown = useRef(false)
  const [maxFx, setMaxFx] = useState(null) // a Max Move's animation: { anim, by, key }
  const [shinyBurst, setShinyBurst] = useState(null) // a shiny just appeared (a key)
  const [sendOut, setSendOut] = useState(null) // you're throwing your Pokémon's ball: { key, ball }
  const [moveFx, setMoveFx] = useState(null) // { anim, by, key, quake }: a move's animation
  const [lunge, setLunge] = useState(null) // who's lunging at the other
  const [zEffect, setZEffect] = useState(null) // { type, key }: the Z-Move's own animation
  const [learning, setLearning] = useState(null) // new moves waiting for you to pick what to forget
  const [newMoves, setNewMoves] = useState([]) // just learned (highlighted)
  const [ballFx, setBallFx] = useState(null) // { id, stage: 'throw' | 'shake' | 'caught' | 'break', shake }
  useBox() // re-render when the Box changes (who you've caught)
  const dexProgress = useDexProgress()
  const [heights, setHeights] = useState(savedHeights)
  const daytime = useTimeOfDay()
  const bag = useBag()
  const wildMoves = useRef(null) // promise of the wild Pokémon's moves
  const timers = useRef([])
  const [, setTick] = useState(0)
  const resting = isResting(partner)
  const left = restLeft(partner)
  const [leaving, setLeaving] = useState(null) // the screen you tried to go to mid-battle ('#/pc'…)

  // Resting with Chansey: count down every second; when done, healed!
  useEffect(() => {
    if (!partner.restUntil) return undefined
    const timer = setInterval(() => {
      if (finishRest()) {
        sfxHeal()
        setLine({ text: `${partnerName(getPartner())} is fully healed! Thank you, Chansey! Ready for another adventure! Bzzt!`, voice: true })
      }
      setTick((n) => n + 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [partner.restUntil])

  // A Revive: no waiting for Chansey
  // (a Revive, or a Max Revive if that's all you have)
  const revive = () => {
    const id = bag.items.revive > 0 ? 'revive' : 'max-revive'
    if (!spendItem(id) || !finishRest(new Date(), { revive: true })) return
    sfxHeal()
    say(`You used a ${ITEMS[id].name}! ${partnerName(getPartner())} is back on its feet! Ready for another adventure! Bzzt!`)
  }

  // the Pokémon's real heights, for sizing battle sprites
  useEffect(() => {
    let alive = true
    loadHeights()
      .then((dm) => alive && setHeights(dm))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  // The moves your partner knows (real ones from PokéAPI)
  const myMoves = usePartnerMoves(partner)

  const name = partnerName(partner)
  const regionName = regionById(region).name
  const say = (text, voice = true) => setLine({ text, voice })
  // Rotom's legendary news: the Ask Rotom pop-up, queued (its sound, cry and line come when it shows)
  // `sound`: 'legendary' | 'shiny' | false; `cry`: a Pokémon id; `then`: 'world' (teleport after);
  // `pick`: a place on the region map ("Show me on the map!") — news of a new location rumbles the
  // phone (long vibration + hard shake) unless `quake: false`
  const newsFlash = (news) =>
    setBroadcasts((list) => [...list, { sound: 'legendary', ...news, key: `${Date.now()}-${list.length}-${Math.random()}` }])
  // …about legendary places opening up (lib/trials.js): one — its own news; several — all of them
  const trialNews = (ids) => {
    const places = ids.map((id) => TRIALS[id])
    const one = places.length === 1
    newsFlash({
      text:
        one && places[0].announce
          ? places[0].announce
          : `Bzzt?! Rotom's picking up something powerful… ${places.length} new locations have been spotted: ${places.map((p) => `the ${p.place} (${p.name})`).join(' and ')}! They're on your ${regionById(places[0].region).name} map now — take them on in any order. KZZZT!`,
      tag: one ? 'Legendary news' : `${places.length} new locations`,
      title: one ? places[0].place : places.map((p) => p.place).join(' · '),
      sub: one ? `✦ ${places[0].name} · ${places[0].title} · ${regionById(places[0].region).name}` : places.map((p) => p.name).join(' & '),
      art: places.map((p) => ({
        src: p.art ?? artworkUrl(p.form ?? p.species),
        fallback: `${SPRITES}/${p.form ?? p.species}.png`,
      })),
      silhouette: true,
      go: 'Show me on the map!',
      pick: ids[0],
      quake: true,
    })
  }
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))
  // Experimentchu joins the battle: a warning bubble (it's an illegal experiment!) while the phone
  // shakes and vibrates — once per battle, when it's first sent out
  const experimentchuEnters = (p) => {
    const owned = p?.uid ? (findOwned(p.uid) ?? p) : p
    if (!isExperimentchu(owned) || expShown.current) return
    expShown.current = true
    later(() => {
      setExpIntro(roll())
      rumblePhone()
      sfxZPower()
    }, 700)
    later(() => setExpIntro(null), 4200)
  }
  // Go! You throw your Pokémon's ball (SendOutEffect); it pops out of the light ~750 ms later and
  // is fully there at 1100 ms — a shiny one only sparkles then (its burst of stars and sound)
  const throwOut = (ball, shiny = false) => {
    const key = roll()
    setSendOut({ key, ball: ball ?? 'poke-ball' })
    sfxSendOut()
    later(() => {
      setSendOut((now) => (now?.key === key ? null : now))
      if (shiny) {
        setShinyBurst(roll())
        sfxShiny()
      }
    }, 1100)
  }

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
  // the Pokédex complete — every species caught: Rotom gives you the Shiny Charm (once)
  const dexDone = dexProgress.caught.filter((id) => id >= 1 && id <= DEX_TOTAL).length >= DEX_TOTAL
  useEffect(() => {
    if (!dexDone || countOf('shiny-charm') || readPref('shinyCharmGiven', false)) return
    writePref('shinyCharmGiven', true)
    receive({ items: { 'shiny-charm': 1 } }, 'Rotom', 'gift')
    later(() => {
      sfxShiny()
      buzzPhone([60, 40, 60, 40, 300])
      say(
        `Bzzt?! You've caught every one of the ${DEX_TOTAL.toLocaleString('en-US')} Pokémon — your Pokédex is COMPLETE! Rotom is so proud… here, take the SHINY CHARM! Shiny Pokémon will show up three times as often now. KZZZT!`,
      )
    }, 1500)
  }, [dexDone]) // eslint-disable-line react-hooks/exhaustive-deps


  // Alola, once Zygarde has joined you: Rotom tells you about the Reassembly Unit (once)
  useEffect(() => {
    if (region !== 'alola' || nobles.zygarde !== 'caught' || readPref('reassemblyNews', false)) return
    writePref('reassemblyNews', true)
    const timer = setTimeout(() => {
      newsFlash({
        text: `Bzzt! Rotom found a new place in Alola — the Zygarde REASSEMBLY UNIT! Bring Zygarde Cells from Kalos: 50 Cells change your Zygarde to its 50% Forme, 100 Cells give it Power Construct — so it can Mega Evolve! It's on your Alola map. Zzt!`,
        tag: 'New location',
        title: 'Reassembly Unit',
        sub: 'Zygarde Cells → its 50% Forme and Power Construct · Alola',
        art: [{ src: artworkUrl(718), fallback: `${SPRITES}/718.png` }],
        go: 'Show me on the map!',
        pick: 'reassembly',
        quake: true,
      })
    }, 1200)
    return () => clearTimeout(timer)
  }, [region, nobles.zygarde])

  const narration = useTypewriter(
    line.text ||
      (resting
        ? `${name} is resting with Chansey. When the timer runs out, you can go on an adventure again. Zzt.`
        : `Bzzt! Pick a region and scan for wild Pokémon around ${name}’s level! Zzt!`),
    { speed: 22, voice: line.voice },
  )

  const ready = Boolean(dexStats && items)
  // a regional form looks and fights as that form (Alolan Rattata is Dark/Normal…)
  const look = partner.form ?? partner.id
  useEffect(() => {
    activeRef.current = shown?.speciesId ? shown : null
  }, [shown])
  useEffect(() => {
    megaRef.current = megaLook
  }, [megaLook])
  // who's fighting: { id (its sprite), speciesId, shiny }
  const fighting = () => activeRef.current ?? { id: look, speciesId: partner.id, shiny: partner.shiny }
  // is your Pokémon out now shiny? (a Trainer battle: the team member fighting, not your partner)
  const myShiny = Boolean(shown?.shiny ?? partner.shiny)
  // before a battle (exploring, scanning, a wild Pokémon or a Trainer in sight): you stand on your
  // platform — your Pokémon is still in its ball
  const waiting = !fight && !sendOut && !['won', 'lost', 'evolving'].includes(phase)

  // In the middle of things — a battle, a wild Pokémon or a Trainer in sight, an evolution, new
  // moves to learn: going to another screen would lose it, so Rotom asks first (LeaveNotice)
  // in the middle of the Pokémon League: locked in until you beat the Champion or lose
  const runRegion = leagueRunOf(league)
  // a legendary you've beaten is waiting (lib/legendCatch.js): locked in until you catch it
  const catchKey = legendToCatch(nobles)
  const catchRegion = legendRegion(catchKey)
  const lockRegion = runRegion ?? catchRegion
  // (no maps while you're in the League — or till you've caught it)
  const mapOpen = mapShown && !lockRegion
  const regionOpen = regionShown && !lockRegion
  // …and you're taken there: its region (the app may have reopened elsewhere), the maps closed —
  // so when it's over you're on the field, not dropped onto a map
  if (lockRegion && region !== lockRegion) setRegion(lockRegion)
  if (catchKey && (mapShown || regionShown)) {
    setMapOpen(false)
    setRegionOpen(false)
  }
  useEffect(() => writePref('adventureRegion', region), [region]) // (where you are, for next time)
  const holding = Boolean(fight) || ['battle', 'evolving', 'found', 'trainer'].includes(phase) || Boolean(learning) || Boolean(lockRegion)
  useEffect(() => {
    if (!holding) return undefined
    setLeaveGuard({ hash: '#/adventure', onBlock: (target) => setLeaving(target) })
    const onUnload = (event) => event.preventDefault()
    window.addEventListener('beforeunload', onUnload)
    return () => {
      setLeaveGuard(null)
      window.removeEventListener('beforeunload', onUnload)
    }
  }, [holding])
  const leaveText = !leaving
    ? ''
    : runRegion
      ? `Bzzt! You're in the Pokémon League, ${trainerName}! There's no leaving now — battle on until you beat the Champion… or lose. Zzt!`
      : catchKey
        ? `Bzzt! ${calmName(catchKey)} is waiting for you, ${trainerName}! You can't leave until it's caught — throw a ball! Zzt!`
      : fight?.pvp
      ? `Bzzt! You're in a live battle with ${trainer?.name ?? 'your friend'}! If you go to another screen, the battle waits — come back to the Adventure to carry on. Don't keep them waiting! Zzt!`
      : fight || phase === 'battle'
      ? `Bzzt! ${trainerName}, you’re in the middle of a battle! If you go to another screen now, the battle ends and this Adventure’s progress is lost. Zzt!`
      : phase === 'trainer'
        ? `Bzzt! ${trainer?.name ?? 'A Trainer'} is waiting to battle you! If you go to another screen now, they’ll be gone. Zzt!`
        : phase === 'found'
          ? `Bzzt! A wild ${wild?.name ?? 'Pokémon'} is right there! If you go to another screen now, it’ll get away. Zzt!`
          : `Bzzt! Hold on, ${trainerName}! If you go to another screen now, what’s happening here is lost. Zzt!`
  // what it holds (up to 6 items, all working at once)
  const heldItems = heldIds(partner).map((id) => ({ id, ...ITEMS[id] }))
  const holds = (effect) => heldItems.some((i) => i.effect === effect)
  const special = isExperimentchu(partner)
  // Arceus holding a Plate: that type (and look) in battle — Multitype
  const plateType = plateTypeOf(partner.id, heldItems)
  const battleLook = plateType ? arceusLook(plateType) : look
  const partnerTypes = plateType ? [plateType] : (dexStats?.types[look] ?? dexStats?.types[partner.id] ?? ['normal'])
  const partnerStats = dexStats?.stats[look] ?? dexStats?.stats[partner.id] ?? [45, 49, 49, 65, 65, 45]
  const busy = phase === 'scanning' || phase === 'battle' || phase === 'evolving' || Boolean(learning)

  // A legendary's place opened up here that Rotom hasn't told you about yet (you just became the
  // Champion — Kanto: the Rocket Hideout; you've caught what it waits on — Sinnoh's Hall of Origin;
  // or it opened while you were away): Rotom introduces it first, once you're free (no battle, no
  // Hall of Fame), and only then does it show on your map
  const heardTrials = useHeardTrials()
  const news = trialsIn(region).filter((id) => trialOpen(id, league, nobles) && !trialHeard(id, heardTrials, nobles))
  const newsKey = news.join()
  const newsWaits =
    busy || Boolean(trainer) || Boolean(hallFx) || Boolean(lockRegion) || Boolean(broadcast) || ['found', 'trainer', 'noble'].includes(phase)
  useEffect(() => {
    if (!newsKey || newsWaits) return undefined
    const timer = setTimeout(() => {
      hearTrials(newsKey.split(','))
      trialNews(newsKey.split(','))
    }, phase === 'idle' ? 1200 : 2600)
    return () => clearTimeout(timer)
  }, [newsKey, newsWaits]) // eslint-disable-line react-hooks/exhaustive-deps
  const mods = battleMods(partner)
  const mood = MOODS[mods.mood] ?? MOODS.content

  // the DexNav chain for this region and partner (see NO_CHAIN)
  const partnerKey = `${partner.id}-${partner.form ?? ''}-${partner.chosenOn}`
  const chain = chainState.region === region && chainState.partner === partnerKey ? chainState : { ...NO_CHAIN, region, partner: partnerKey }
  const saveChain = (next) => {
    setChainState(next)
    writePref('dexnavChain', next)
    bestStat('bestChain', next.count)
  }
  const breakChain = (why) => {
    if (chain.count > 0) later(() => say(`${why} Zzt… the DexNav chain of ${chain.count} was broken.`), 1600)
    saveChain({ ...NO_CHAIN, region, partner: partnerKey })
  }

  const chooseRegion = (id) => {
    if (busy) return
    setRegion(id)
    writePref('adventureRegion', id)
    setPhase('idle')
    setWild(null)
  }

  // From the world map: fly to a region (after `delay` ms, while your partner flies over) and explore
  const travel = (id, delay) => {
    if (busy) return
    const name = regionById(id).name
    if (delay) {
      sfxFly()
      say(`Bzzt! Flying to ${name}… zzt…`)
    }
    later(() => {
      chooseRegion(id)
      setMapOpen(false)
      setRegionOpen(true)
      say(
        leagueOf(id)
          ? `Welcome to ${name}! Pick a Gym on the map — or scan for wild Pokémon! Zzt!`
          : `Welcome to ${name}! Scan the surroundings for wild Pokémon! Zzt!`,
      )
    }, delay)
  }
  // the region's own map: its Gyms, the League, and Scan
  const openRegion = () => {
    if (busy || phase === 'found') return
    sfxTab()
    setMapFocus(null)
    setRegionOpen(true)
    setPhase('idle')
    setWild(null)
    setTrainer(null)
    setNearby([])
    say(`Bzzt! The ${regionName} map! Pick a Gym — or scan for wild Pokémon! Zzt!`)
  }
  const openMap = () => {
    if (busy || phase === 'found') return
    sfxTab()
    setRegionOpen(false)
    setMapFocus(null)
    setMapOpen(true)
    setPhase('idle')
    setWild(null)
    setTrainer(null)
    setNearby([])
    say('Bzzt! Where to? Tap a region on the map! Zzt!')
  }

  const scan = () => {
    if (!ready || busy || resting) return
    setLastFrom('scan')
    setBallFx(null)
    setNewMoves([])
    // in a bad mood it sometimes won't go
    if (roll() < mods.refuse) {
      sfxGrumble()
      buzzPhone([70])
      setPhase('idle')
      setWild(null)
      say(`${name} doesn’t want to go on an adventure right now… ${mood.emoji} Try cheering it up in the PC Box! Zzt.`)
      return
    }
    setPhase('scanning')
    setWild(null)
    setHp({ partner: 100, wild: 100 })
    say(`Bzzt! Scanning the area around ${regionName}… zzt… zzt…`)
    // radar pings while scanning
    for (let i = 0; i < 4; i++) later(sfxRadar, i * 600)
    // what's out there is decided now, so the DexNav's magnifying glass can lock onto it
    // pseudo-legendaries only turn up once you've become this region's Champion (Hisui: once all
    // five Nobles are calmed)
    const pseudoOpen = region === 'hisui' ? originOpen(nobles) : Boolean(progressOf(league, region).champion)
    // Kalos: now and then your partner picks up Zygarde Cells (1–3) — for the Reassembly Unit in Alola
    if (region === 'kalos' && roll() < CELL_CHANCE) {
      const cells = 1 + Math.floor(roll() * 3)
      later(() => receive({ items: { 'zygarde-cell': cells } }, name, 'find'), 2600)
    }
    // a roaming legendary (Kanto's birds, Johto's beasts — once you've caught Lugia / Ho-Oh), now and then
    const roaming = roamersIn(region, nobles).filter((id) => !nobles[`roam-${id}`])
    const found =
      roaming.length && roll() < ROAM_CHANCE
        ? makeRoamer(roaming[Math.floor(roll() * roaming.length)], partner.level, items, dexStats)
        : scanForPokemon({ region, partner, items, dexStats, chart, time: daytime, pseudoOpen })
    const spot = () => ({ x: 12 + Math.round(roll() * 76), y: 24 + Math.round(roll() * 60) })
    const pool = encounterPool(region, partner, items, dexStats, daytime, pseudoOpen).filter((item) => item.id !== found?.item.id)
    const critters = Array.from({ length: Math.min(4, pool.length) }, () => {
      const item = pool[Math.floor(roll() * pool.length)]
      return { id: regionalFormOf(dexStats, item.id, region) ?? item.id, ...spot() }
    })
    // Trainers about (0–2): the DexNav may lock onto one — then it's a Trainer battle
    // (their Pokémon's levels are around your team's average level — your partner's, with no team)
    const teamLevel = Math.round(myTeam.reduce((sum, p) => sum + p.level, 0) / myTeam.length)
    const trainers = Array.from({ length: roll() < 0.55 ? (roll() < 0.35 ? 2 : 1) : 0 }, () => ({
      trainer: makeTrainer({ region, partner: { ...partner, level: teamLevel }, items, dexStats, random: roll }),
      ...spot(),
    }))
    const trainerTarget = trainers.length && roll() < 0.35 ? trainers[0] : null
    setNearby([])
    setTrainer(null)
    setDexNav({
      key: roll(),
      critters: trainerTarget && found ? [...critters, { id: found.shape, ...spot() }] : critters,
      target: trainerTarget ? { trainer: trainerTarget.trainer.cls, x: trainerTarget.x, y: trainerTarget.y } : { id: found?.shape ?? null, ...spot() },
      trainers: trainers.filter((t) => t !== trainerTarget).map((t) => ({ cls: t.trainer.cls, x: t.x, y: t.y })),
      path: [spot(), spot()],
      chain: chain.count,
    })
    later(() => setDexNav(null), 2400)
    later(() => {
      if (trainerTarget) return meetTrainer(trainerTarget.trainer)
      setNearby(trainers.map((t) => t.trainer))
      if (!found) {
        setPhase('nothing')
        say('Zzt… nothing nearby. Let’s scan again!')
        return
      }
      // now and then it's shiny; it has one of its regular abilities — or, now and then (more
      // often the longer the DexNav chain), its hidden ability or an egg move
      const shiny = roll() < SHINY_ODDS * chainShiny(chain.count) * (countOf('shiny-charm') ? SHINY_CHARM_BOOST : 1)
      const abilities = abilityList(dexStats, found.item.id, found.form)
      const hidden = Boolean(abilities?.[2]) && roll() < chainHidden(chain.count)
      const abilitySlot = hidden ? 3 : wildAbilitySlot(abilities, roll)
      const withEgg = roll() < chainEgg(chain.count)
      setWild({ ...found, shiny, abilitySlot, hidden, eggMove: null })
      setPhase('found')
      if (shiny) {
        bumpStat('shiniesSeen')
        setShinyBurst(roll())
        later(sfxShiny, 300)
      }
      wildMoves.current = movesAt(found.shape, found.level)
        .then(async (moves) => {
          if (!withEgg || !moves) return moves
          const egg = await pickEggMove(found.shape, moves.map((m) => m.id), roll).catch(() => null)
          if (!egg) return moves
          setWild((w) => (w ? { ...w, eggMove: egg.name } : w))
          // it knows the egg move in place of its oldest move
          return moves.length < 4 ? [...moves, egg] : [egg, ...moves.slice(1)]
        })
        .catch(() => null)
      markSeen(found.item.id)
      sfxEncounter(found.rarity)
      later(() => playPokemonCry({ id: found.item.id, form: found.form }), found.rarity === 'legendary' ? 1900 : 650)
      const wildName = found.name
      const when =
        found.activeTime === 'night'
          ? ' It only comes out at night!'
          : found.activeTime === 'day'
            ? ' It only comes out during the day!'
            : ''
      if (legendEncounter(found)) setLegendaryMusic()
      if (found.roaming) {
        buzzPhone([80, 60, 80, 60, 300])
        const text = `KZZZT!! My radar is going wild! The roaming ${wildName}, Lv. ${found.level}! No ball will work until you beat it — battle it, and then any ball will catch it! Don't let it get away!`
        say(text)
        newsFlash({
          text,
          tag: 'Roaming legendary',
          title: wildName,
          sub: `Lv. ${found.level} · roaming ${regionName}`,
          art: [{ src: artworkUrl(found.item.id), fallback: `${SPRITES}/${found.item.id}.png` }],
          ok: "Let's go!",
          sound: false,
        })
      } else if (found.rarity === 'legendary') {
        buzzPhone([80, 60, 80, 60, 160])
        say(`KZZZT! My radar is going wild! A legendary ${wildName}, Lv. ${found.level}, appeared!`)
      } else if (found.rarity === 'pseudo') {
        buzzPhone([60, 50, 60])
        say(`Bzzt! A rare ${wildName}, Lv. ${found.level}! Those hardly ever show up!`)
      } else if (shiny) {
        buzzPhone([40, 40, 40, 40, 120])
        say(`Bzzt-bzzt!! A SHINY ${wildName}, Lv. ${found.level}! Its colours are different! Don’t let it get away!`)
      } else say(`A wild ${wildName}, Lv. ${found.level}, is nearby!${when} Battle it? Zzt!`)
    }, 2400)
  }

  const run = () => {
    if (phase !== 'found') return
    if (legendEncounter(wild)) setBattleMusic(region)
    setPhase('idle')
    setWild(null)
    sfxRun()
    say('Got away safely! Bzzt!')
    bumpStat('runs')
    breakChain('You ran.')
  }

  // ---------- Trainer battles ----------

  // your team for a Trainer battle: My Team (Pokémon you own), or just your partner
  const myTeam = (() => {
    const members = team.map((m) => memberOwned(m)).filter(Boolean)
    return members.length ? members : [partner]
  })()

  // A Trainer wants to battle: get ready (you can change your team first)
  const meetTrainer = (t, line = null, fallback = null) => {
    if (resting) return
    setTrainer(t)
    setWild(null)
    setNearby((list) => list.filter((other) => other.key !== t.key))
    setPhase('trainer')
    // a Gym Leader, the Elite Four, the Champion: their own battle theme from here
    if (t.league) setLeagueMusic(t.league.region, t.league.kind === 'gate' ? 'elite' : t.league.kind)
    if (t.origin || t.trial) setLegendaryMusic()
    sfxEncounter('pseudo')
    buzzPhone([50, 40, 50])
    // a Gym Leader, the Elite Four, a Champion: what they say to you, first
    // (in a speech bubble beside them, not in Rotom's line)
    const quote = t.league ? (leaderLine(t.league.who, 'hi', t.league.defense ? 'defense' : t.league.kind) ?? fallback) : null
    setSpeech(quote ? { text: quote, cls: t.cls, art: t.art, name: t.league.who, after: false } : null)
    const top = t.league ? Math.max(...t.team.map((m) => m.level)) : 0
    say(
      line ??
      (t.league?.defense
        ? `Bzzt! You're the Champion now, ${trainerName} — and here comes a challenger: ${t.league.who}! Defend your title! No healing! KZZZT!`
        : t.league?.rematch
        ? `Bzzt! REMATCH! ${t.name} brings a full team of ${t.team.length} — up to Lv. ${top}! ${t.league.kind === 'gym' ? 'No Badge this time, but a bigger prize!' : 'No healing in the League!'} KZZT!`
        : t.league
          ? t.league.kind === 'gym'
            ? `Bzzt! ${t.name} accepts your challenge, ${trainerName}! ${t.team.length} Pokémon — win the ${t.league.badge}! Zzt!`
            : t.league.kind === 'champion'
              ? `Bzzt! The Champion, ${t.league.who}, is waiting! Beat them and become the Champion! KZZZT!`
              : `Bzzt! ${t.name} of the Pokémon League awaits! ${t.team.length} Pokémon. Zzt!`
          : `Bzzt! ${t.name} wants to battle you, ${trainerName}! They have ${t.team.length} Pokémon. Win and the prize money is huge! Zzt!`),
    )
  }

  // Take on a Gym Leader, one of the Elite Four or the Champion of the region you're in
  const challenge = (kind, index) => {
    if (resting || !dexStats || !items) return
    setLastFrom('map')
    if (kind === 'noble') return meetNoble(index)
    if (kind === 'catch-noble') return meetCalmNoble(index)
    if (kind === 'origin') return meetArceus()
    if (kind === 'trial') return meetTrial(index)
    // once you're the region's Champion, they all battle you again at full strength — a rematch
    // run: the 8 Gyms in order, then the League
    const rematch = rematchOn(league, region)
    if (rematch && kind === 'gym' && index !== nextRematchGym(league, region)) return
    if (rematch && kind !== 'gym' && !rematchLeagueOpen(league, region)) return
    // tapping Enter! at the Pokémon League: you're in — no way out until you beat the Champion or lose
    // (no Leave even before the first battle)
    if (kind !== 'gym' && leagueOf(region) && !runRegion) enterLeague(region)
    // a surprise on the way into the League (Alola: Kahuna Nanu), before the first of the Elite Four
    if (kind === 'elite' && index === 0 && leagueOf(region)?.gatekeeper && !progressOf(league, region).gate) {
      const gate = makeLeader({ region, kind: 'gate', items, dexStats, rematch })
      if (gate)
        return meetTrainer(
          gate,
          `Bzzt?! Someone's blocking the way to the League… It's ${gate.name}! ${gate.team.length} Pokémon — no healing after this! Zzt!`,
        )
    }
    // you hold the title: the Champions come to challenge you instead
    const defense = rematch && kind === 'champion' && holdsTitle(league, region)
    const t = makeLeader({ region, kind, index, items, dexStats, starter: starterType(), rematch, defense })
    if (t) meetTrainer(t)
  }
  const prizeOf = (t) => (t.origin ? ORIGIN_PRIZE : t.trial ? TRIAL_PRIZE : t.league ? leaguePrize(t) : trainerPrize(t))

  // ---------- Hisui's Noble Pokémon (lib/nobles.js) ----------

  // A frenzied Noble: battle it to calm it down (no Poké Ball works until then)
  const meetNoble = (index) => {
    const noble = makeNoble(index, items, dexStats)
    if (!noble || nobles[index]) return
    setTrainer(null)
    setNearby([])
    setBallFx(null)
    setWild(noble)
    setPhase('found')
    setHp({ partner: 100, wild: 100 })
    sfxEncounter('legendary')
    buzzPhone([80, 60, 80, 60, 300])
    wildMoves.current = movesAt(noble.shape, noble.level)
    say(
      `Bzzt?! The Noble ${noble.name}, ${NOBLES[index].title}, is in a frenzy! It's far tougher than a wild Pokémon — and no Poké Ball will work on it. Battle it to calm it down! KZZT!`,
    )
  }

  // The Hall of Origin: a frenzied Arceus, in every one of its forms (lib/origin.js)
  const meetArceus = () => {
    // (one time only: once Arceus is caught, the Hall is quiet)
    if (!originOpen(nobles) || nobles.origin) return
    const t = makeArceusTrial(dexStats)
    buzzPhone([120, 80, 120, 80, 400])
    const text = `Bzzt…?! The Hall of Origin… A blinding light — it's ARCEUS, in a frenzy! It will fight as every one of its forms, one after another — ${t.team.length} in all, Lv. ${t.team[0].level}, no healing — and its original form last, twice as tough. Bring your strongest team! KZZZT!`
    meetTrainer(t, text)
    newsFlash({
      text,
      tag: 'Legendary encounter',
      title: 'Arceus',
      sub: 'The Original One · Hall of Origin',
      art: [{ src: artworkUrl(493), fallback: `${SPRITES}/493.png` }],
      ok: "Let's go!",
      sound: false,
    })
  }

  // Sinnoh's Hall of Origin, after Dialga and Palkia: Shaymin comes out of hiding and joins you
  // (holding its Gracidea), and Rotom finds the items Dialga and Palkia dropped
  // "Show me on the map!": the region map, with that place picked
  const showNewsPlace = () => {
    const pick = broadcast?.pick
    setBroadcasts((list) => list.slice(1))
    if (!pick || busy || phase === 'found' || phase === 'trainer') return
    setMapFocus(pick)
    setMapOpen(false)
    setRegionOpen(true)
    setPhase('idle')
    setWild(null)
    setNearby([])
  }

  // the pop-up closed: the next one in the queue — and after "caught!", Rotom teleports you
  const closeBroadcast = () => {
    const done = broadcasts[0]
    setBroadcasts((list) => list.slice(1))
    if (done?.then === 'world') teleportToWorld()
  }
  // Rotom teleports you back to the World Map (a flash of light)
  const teleportToWorld = () => {
    sfxFly()
    buzzPhone([30, 30, 30, 30, 120])
    setTeleportFx(Date.now())
    later(() => setTeleportFx(null), 900)
    setBallFx(null)
    setWild(null)
    setTrainer(null)
    setNearby([])
    setRegionOpen(false)
    setMapFocus(null)
    setMapOpen(true)
    setPhase('idle')
    setBattleMusic(region)
    say(`Bzzt! Rotom teleported you back to the World Map! Where to next, ${trainerName}? Zzt!`)
  }

  const shayminJoins = () => {
    const mark = markFor('shaymin') // (its Gratitude Mark)
    addCaught({ id: 492, species: 'Shaymin', level: 70, moves: [], held: ['gracidea'], ball: 'poke-ball', reward: true, ribbons: mark ? [mark.id] : null })
    receive({ items: { 'adamant-crystal': 1, 'lustrous-globe': 1 } }, 'Rotom', 'gift')
    bumpStat('catches')
    newsFlash({
      text: `Bzzt?! A little Pokémon peeks out from behind the pillars… it's SHAYMIN! It's been hiding from Dialga and Palkia — and it wants to come with you! It hopped into a Poké Ball, holding a Gracidea: in battle, it'll change into its Sky Forme! …And Bzzt! Rotom found what Dialga and Palkia dropped: the ADAMANT CRYSTAL and the LUSTROUS GLOBE — give them to Dialga and Palkia to hold, and they'll change into their Origin Formes in battle!${mark ? ` Shaymin carries the ${mark.name.toUpperCase()} — for being so brave. KZZZT!` : ' KZZZT!'}`,
      tag: 'A new friend',
      title: 'Shaymin joined you!',
      sub: `Holding a Gracidea${mark ? ` · ${mark.name}` : ''}`,
      mark: mark?.id,
      art: [{ src: artworkUrl(492), fallback: `${SPRITES}/492.png` }],
      sound: 'shiny',
      cry: 492,
    })
  }

  // A legendary trial (Johto, once you're Champion: Ho-Oh, Lugia — lib/trials.js): its guardians, then it
  const meetTrial = (id) => {
    const trial = TRIALS[id]
    if (!trial || !trialOpen(id, league, nobles) || nobles[id]) return
    const t = makeTrial(id, dexStats)
    buzzPhone([120, 80, 120, 80, 400])
    const text = trial.shatter
      ? `Bzzt?! ${trial.intro} Lv. ${trial.level}! Break its armor, then calm the Mewtwo inside — twice as tough — no healing! KZZZT!`
      : `Bzzt?! ${trial.intro} ${t.team.length} Pokémon in a row — Lv. ${trial.guardLevel} guardians, then ${trial.name} at Lv. ${trial.level}, twice as tough — no healing! KZZZT!`
    meetTrainer(t, text)
    // …and Rotom tells you in its pop-up
    newsFlash({
      text,
      tag: 'Legendary encounter',
      title: trial.name,
      sub: `${trial.title} · ${trial.place}`,
      art: [{ src: trial.art ?? artworkUrl(trial.form ?? trial.species), fallback: `${SPRITES}/${trial.form ?? trial.species}.png` }],
      ok: "Let's go!",
      sound: false,
    })
  }

  // A calmed Noble (or Arceus, or a trial's legendary) waits for you: throw any ball — it always works
  const meetCalmNoble = (index) => {
    setLastFrom('map')
    const noble =
      index === 'origin'
        ? makeArceusWild(items, dexStats)
        : TRIALS[index]
          ? makeTrialWild(index, items, dexStats)
          : isRoamKey(index)
            ? makeRoamer(Number(index.slice(5)), partner.level, items, dexStats)
            : makeNoble(index, items, dexStats)
    if (!noble || nobles[index] !== 'calmed') return
    setTrainer(null)
    setNearby([])
    setBallFx(null)
    setWild({ ...noble, calmed: true })
    if (legendEncounter(noble)) setLegendaryMusic()
    setHp({ partner: 100, wild: 25 }) // (worn out from the battle — but not fainted)
    setPhase('noble')
    later(() => playPokemonCry({ id: noble.item.id, form: noble.form }), 300)
    const only = onlyBallFor(noble)
    say(
      `${noble.name} has calmed down and is looking at you… ${only ? `Only ${only === ORIGIN_BALL ? 'an Origin Ball' : 'a Master Ball'} can hold it — Rotom has one!` : 'Throw any ball'} — it wants to come with you! Zzt!`,
    )
  }
  // the one ball a legendary can be caught with: Team Rocket's Mewtwo a Master Ball; Hisui's
  // Noble Pokémon, Arceus and Giratina an Origin Ball — or null (any ball that works here)
  const onlyBallFor = (w) =>
    TRIALS[w?.noble]?.masterOnly
      ? 'master-ball'
      : region === 'hisui' && (typeof w?.noble === 'number' || w?.noble === 'origin' || TRIALS[w?.noble]?.region === 'hisui')
        ? ORIGIN_BALL
        : null
  // what a ball's catch rate depends on, now (lib/balls.js ballBonus)
  const ballCtx = () => ({
    wild,
    foe: fight?.foe,
    turn: (fight?.turn ?? 0) + 1,
    night: timeOfDay() === 'night',
    myLevel: fight?.me?.level ?? partner.level,
    mySpecies: fight?.me?.display?.speciesId ?? partner.id,
    caughtBefore: Boolean(wild && dexProgress.caught.includes(wild.item.id)),
    dexStats,
  })

  const throwAtNoble = (ballId) => {
    if (phase !== 'noble' || !wild?.calmed) return
    // (no balls at all? Rotom has a spare Poké Ball for this — or the Master Ball / Origin Ball
    // that only it can be caught with)
    const only = onlyBallFor(wild)
    if (only && ballId !== only) return
    if (ballId && !spendItem(ballId) && !only) return
    const ball = ballId ?? (region === 'hisui' ? 'lapoke-ball' : 'poke-ball')
    const noble = wild
    setPhase('battle') // (busy while the ball flies)
    setBallFx({ id: ball, stage: 'ready', shake: 0 })
    say(`You threw a ${ITEMS[ball].name}!`)
    later(() => {
      sfxThrow()
      setBallFx((fx) => ({ ...fx, stage: 'throw', shake: 0 }))
    }, 200)
    for (let i = 1; i <= 3; i++)
      later(() => {
        sfxBallShake()
        setBallFx((fx) => ({ ...fx, stage: 'shake', shake: i }))
      }, 600 + i * 700)
    later(() => {
      sfxCaught()
      buzzPhone([40, 60, 40])
      setBallFx((fx) => ({ ...fx, stage: 'caught' }))
      catchNoble(noble.noble)
      bumpStat('catches')
      const heldOnCatch = TRIALS[noble.noble]?.heldOnCatch
      // a legendary's own mark (lib/ribbons.js MARKS): Mewtwo the Team Rocket Mark, Arceus the Mark of a God…
      const mark = markFor(noble.noble)
      // a legendary (not a Noble): Rotom's pop-up congratulates you — then teleports you to the World Map
      const congrats = (text) =>
        later(
          () =>
            newsFlash({
              text: `${text.replace(/\s*K?Z+T!$/, '')}${mark ? ` And look — it carries the ${mark.name.toUpperCase()}!` : ''} Rotom will teleport you back to the World Map. KZZZT!`,
              tag: 'Caught!',
              title: `${noble.name} was caught!`,
              sub: mark ? `${mark.name} · ${mark.story}` : null,
              mark: mark?.id,
              art: [{ src: artworkUrl(noble.form ?? noble.item.id), fallback: `${SPRITES}/${noble.form ?? noble.item.id}.png` }],
              ok: 'Back to the World Map',
              then: 'world',
              sound: 'shiny',
            }),
          1400,
        )
      addCaught({
        id: noble.item.id,
        form: noble.form,
        species: noble.name,
        level: noble.level,
        moves: [],
        abilitySlot: noble.abilitySlot,
        ball,
        reward: true,
        ...(heldOnCatch ? { held: heldOnCatch } : {}),
        ribbons: mark ? [mark.id] : null,
      })
      setPhase('won')
      if (legendEncounter(noble)) later(() => setBattleMusic(region), 3500)
      later(() => playPokemonCry({ id: noble.item.id, form: noble.form }), 900)
      if (noble.noble === 'origin') {
        // Arceus: and Rotom hands over all its Plates
        receive({ items: Object.fromEntries(PLATES.map(([id]) => [id, 1])) }, 'Rotom', 'gift')
        const text = `Gotcha! ARCEUS was caught! It's been sent to your PC Box. …Bzzt! And Rotom found all ${PLATES.length} of its Plates! Give Arceus one to hold — in battle it takes that Plate's type. KZZZT!`
        say(text)
        congrats(text)
      } else if (TRIALS[noble.noble] || isRoamKey(noble.noble)) {
        const t = TRIALS[noble.noble]
        // (Eternatus: Rotom finds Max Soup at the den)
        if (t?.giftOnCatch) receive({ items: t.giftOnCatch }, 'Rotom', 'gift')
        const text =
          t?.caughtText ??
          (heldOnCatch
            ? `Gotcha! ${noble.name} was caught! It's been sent to your PC Box — holding the ${heldOnCatch.map((id) => ITEMS[id].name).join(' and ')}! With it, ${noble.name} changes into its ${t.formName ?? 'Origin Forme'} in battle. KZZZT!`
            : `Gotcha! ${noble.name} was caught! It's been sent to your PC Box. KZZZT!`)
        say(text)
        congrats(text)
        // a trial that opens with this catch (Kalos: Xerneas after Yveltal, Lumiose after both) —
        // its news comes next (Rotom's pop-ups queue up: after "caught!")
        const next = TRIALS[noble.noble] ? trialsAfter(noble.noble, nobles) : []
        hearTrials(next)
        if (TRIALS[noble.noble]?.then === 'shaymin') later(shayminJoins, 1500)
        if (next.length) later(() => trialNews(next.slice(0, 1)), 1600)
      }
      else
        say(
          `Gotcha! The Noble ${noble.name} was caught! It's been sent to your PC Box${mark ? ` — and it carries the ${mark.name.toUpperCase()}!` : '.'} KZZZT!`,
        )
    }, 3200)
  }

  // the battle details of one of your Pokémon (`moves`: its moves' details)
  const specFor = (p, moves) => {
    const shape = p.form ?? p.id
    const types = dexStats?.types[shape] ?? dexStats?.types[p.id] ?? ['normal']
    const held = heldIds(p).map((id) => ({ id, ...ITEMS[id] }))
    const has = (effect) => held.some((i) => i.effect === effect)
    const isSpecial = isExperimentchu(p)
    // Arceus holding a Plate: that type and look (Multitype), and Judgment of that type
    const plate = plateTypeOf(p.id, held)
    return {
      name: partnerName(p),
      level: p.level,
      // (its training in the PC: EVs, and IVs from Hyper Training)
      ivs: p.ivs ?? null,
      evs: p.evs ?? null,
      types: plate ? [plate] : types,
      stats: dexStats?.stats[shape] ?? dexStats?.stats[p.id] ?? [45, 49, 49, 65, 65, 45],
      moves: withJudgment(moves?.length ? moves : basicMoves(types), plate),
      // an exclusive Z-Crystal (Pikashunium Z) does nothing unless its own Pokémon holds it
      items: held.map((item) =>
        item.zType && !zFits(item, p.id, p.form)
          ? { ...item, zType: null }
          : item.effect === 'mask' && p.id !== OGERPON
            ? { ...item, effect: null } // (only Ogerpon can wear its masks)
            : item,
      ),
      megas: megasOf(p, held, dexStats),
      bond: bondOf(p, dexStats),
      // Max Soup: its Gigantamax form — or, for Experimentchu, Dynamax (it grows huge as it is)
      // (Experimentchu: its Electric Max Move is its own, Max Sparksurf)
      gmax: has('max-soup') ? (gmaxOf(p) ?? (isSpecial ? { id: null, move: 'Max Sparksurf', type: 'electric', fx: 'voltcrash' } : null)) : null,
      tera: teraOf(p, held.find((i) => i.kind === 'tera') ?? null, dexStats),
      stackAll: isSpecial,
      isTerapagos: p.id === TERAPAGOS,
      mastery: has('seed-of-mastery') && (isSpecial || masteryFits(dexStats, p)),
      shift: shiftOf(p, dexStats),
      ability: abilityOf(dexStats, p)?.name ?? null,
      display: { id: plate ? arceusLook(plate) : shape, types: plate ? [plate] : types, speciesId: p.id, uid: p.uid, name: partnerName(p), level: p.level, shiny: Boolean(p.shiny), ball: ballOf(p) },
    }
  }

  // a Trainer's Pokémon's battle details
  // a Trainer's Poké Balls: tougher Trainers use better ones
  const TRAINER_BALL = { youngster: 'poke-ball', lass: 'poke-ball', ranger: 'great-ball', trainer: 'great-ball', ace: 'ultra-ball', acef: 'ultra-ball' }
  const trainerSpec = async (m, trainerBall = 'poke-ball') => {
    // (Arceus's forms in the Hall of Origin: a set of moves, Judgment of each form's type)
    const moves = m.moveSet
      ? withJudgment((await within(loadMoves(m.moveSet).catch(() => null), 4000)) ?? [], m.judgment)
      : await within(movesAt(m.shape, m.level).catch(() => null), 4000)
    const held = m.held.map((id) => ({ id, ...ITEMS[id] })).filter((i) => i.name)
    const has = (effect) => held.some((i) => i.effect === effect)
    const p = { id: m.speciesId, form: m.form, species: m.name, abilitySlot: m.abilitySlot, ability: m.ability ?? null }
    return {
      name: m.name,
      level: m.level,
      types: m.types,
      stats: dexStats?.stats[m.shape] ?? dexStats?.stats[m.speciesId] ?? [60, 60, 60, 60, 60, 60],
      moves: moves?.length ? moves : basicMoves(m.types),
      items: held,
      megas: megasOf(p, held, dexStats),
      gmax: has('max-soup') ? gmaxOf(p) : null,
      tera: teraOf(p, held.find((i) => i.kind === 'tera') ?? null, dexStats),
      mastery: has('seed-of-mastery') && masteryFits(dexStats, p),
      shift: shiftOf(p, dexStats),
      ability: m.ability ?? abilityAt(abilityList(dexStats, m.speciesId, m.form), m.abilitySlot ?? 1)?.name ?? null,
      display: { ...m, item: { id: m.speciesId }, rarity: 'normal', shiny: Boolean(m.shiny), held: m.held, ball: trainerBall },
    }
  }

  const trainerBattle = async () => {
    if (phase !== 'trainer' || !trainer) return
    const t = trainer
    // the first Elite Four battle (or its gatekeeper): you're in the League now — no way out
    if (t.league && t.league.kind !== 'gym' && !runRegion) enterLeague(t.league.region)
    setPhase('battle')
    setActing(true)
    setPartyOpen(false)
    // a Gym Leader, the Elite Four, a Champion: the VS scene first (while everything loads)
    const intro = t.league || t.origin || t.trial ? new Promise((done) => later(done, VERSUS_LENGTH)) : null
    if (t.league || t.origin || t.trial) {
      setVersus({ key: roll(), defending: Boolean(t.league?.defense), leader: { art: t.art, title: t.title, name: t.league?.who ?? t.name, pokemon: Boolean(t.origin || t.trial) } })
      sfxVersus()
      buzzPhone([30, 40, 30, 400, 150])
      later(() => setVersus(null), VERSUS_LENGTH)
    } else sfxBattleStart()
    say(`${t.name} wants to battle! Bzzt!`)
    const loaded = await Promise.all(
      myTeam.map(async (p) => {
        if (p.uid === partner.uid && myMoves?.length) return myMoves
        const ids = p.moves?.length ? p.moves : null
        return within((ids ? loadMoves(ids) : movesAt(p.form ?? p.id, p.level)).catch(() => null), 4000)
      }),
    )
    const specs = myTeam.map((p, i) => specFor(p, loaded[i]))
    const specsOut = await Promise.all(t.team.map((m) => trainerSpec(m, t.ball ?? TRAINER_BALL[t.cls])))
    // a legendary's trial, Arceus in the Hall of Origin: every one of its forms at max IVs and EVs
    const foes = t.trial || t.origin ? specsOut.map((spec) => ({ ...spec, ...LEGEND_TRAINING })) : specsOut
    if (intro) await intro
    const created = createBattle({ team: specs, trainer: { ...t, team: foes }, chart, mods })
    // the Pokémon League: no healing between its battles — your team as the last one left it
    const leagueRun = t.league && t.league.kind !== 'gym'
    const start = leagueRun ? carryOver(created, progressOf(league, t.league.region).team) : created
    // Arceus's original form (the last one): twice as tough
    // (a trial's legendary, last: twice the HP too)
    if (t.origin || t.trial) {
      const last = start.foeParty[start.foeParty.length - 1]
      last.maxHp *= t.origin ? ORIGIN_FINAL_HP : (t.finalHp ?? TRIAL_FINAL_HP)
      last.hp = last.maxHp
      // (a frenzied legendary — Giratina: its Origin Forme tougher too)
      if (t.guardHp && t.guardHp !== 1)
        for (const f of start.foeParty.slice(0, -1)) {
          f.maxHp = Math.round(f.maxHp * t.guardHp)
          f.hp = f.maxHp
        }
    }
    const lead = specs[start.myIndex]
    setFight(start)
    setMegaArmed(null)
    setZArmed(false)
    setGmaxArmed(false)
    setTeraArmed(false)
    setStyleArmed(null)
    setStyleFx(null)
    setCond({ partner: null, wild: null })
    setAbilityFx(null)
    setTeraOn(null)
    setMegaLook(null)
    setGiant(false)
    setWildLook(null)
    setWildGiant(false)
    setWildTera(null)
    setHp({ partner: hpPct(start.me), wild: 100 })
    setCond({ partner: start.me.status ?? null, wild: null })
    activeRef.current = lead.display
    setShown(lead.display)
    expShown.current = false
    throwOut(lead.display.ball, lead.display.shiny)
    experimentchuEnters(lead.display)
    setWild(foes[0].display)
    say(`${t.name} sent out ${foes[0].name}! Go, ${lead.name}!`)
    later(() => playPokemonCry({ id: foes[0].display.speciesId, form: foes[0].display.form }), 400)
    later(() => document.querySelector('.battle-moves')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 100)
    const shifted = teraShift(start)
    const entered = enterBattle(shifted.battle)
    const opening = [...shifted.events, ...entered.events]
    if (opening.length) later(() => setFight(entered.battle), 1200)
    let at = 1200
    for (const event of opening) {
      later(() => showEvent(event), at)
      at += eventDelay(event)
    }
    later(() => {
      setActing(false)
      say(`What will ${lead.name} do?`)
    }, at)
  }

  // A Trainer battle is over: a big prize for a win (×2 with an Amulet Coin) and EXP for your team (no catching)
  const finishTrainer = (won, final = null) => {
    const t = trainer
    if (t?.league || t?.origin || t?.trial) later(() => setBattleMusic(region), 2500) // (after the win / loss jingle)
    bumpStat('foesDefeated', final?.foeParty?.filter((f) => f.hp <= 0).length ?? 0)
    setActing(false)
    setFight(null)
    setShown(null)
    setMegaLook(null)
    setGiant(false)
    setTeraOn(null)
    setWildLook(null)
    setWildGiant(false)
    setWildTera(null)
    setPartyOpen(false)
    setWild(null)
    // a live battle with a friend: no prize, no EXP, no resting — just for fun
    if (t?.friend) {
      endLive()
      setPhase(won ? 'won' : 'lost')
      if (won) sfxWin()
      else sfxLose()
      buzzPhone(won ? [60, 40, 60, 40, 200] : [80])
      say(
        won
          ? `${trainerName} beat ${t.name} in a live battle! ${final?.forfeit ? `${t.name} forfeited — ` : ''}What a battle! KZZZT!`
          : `${final?.forfeit ? 'You forfeited. ' : ''}${t.name} won this time… Good battle, though! Your team's fine — it was just for fun. Zzt.`,
      )
      setTrainer(null)
      return
    }
    if (won) {
      // (an Amulet Coin held by any Pokémon that battled: twice the prize money)
      const coin = battled(final).some((p) => heldIds(p).some((id) => ITEMS[id]?.effect === 'amulet-coin'))
      const prize = prizeOf(t) * (coin ? 2 : 1)
      setPhase('won')
      sfxWin()
      receive({ money: prize }, null, 'prize')
      bumpStat('trainerWins')
      bumpStat('prizeMoney', prize)
      buzzPhone([60, 40, 60, 40, 200])
      // your partner fainted in it: it rests with Chansey before you can explore again
      // (in the League your team carries on as it is instead)
      const leagueRun = t.league && t.league.kind !== 'gym'
      const partnerDown = !leagueRun && final?.myParty?.some((f) => f.display?.uid === partner.uid && f.hp <= 0)
      const rest = partnerDown ? ` ${name} fainted, though — Chansey will take care of it: rest for ${clock(startRest())}.` : ''
      const leagueLine = t.league ? leagueWin(t, final) : t.origin ? originWin() : t.trial ? trialWin(t.trial) : ''
      const expLine = teamExp(t, final)
      // what they say, beaten: in a speech bubble beside them (they stay on the field for it)
      const quote = t.league ? leaderLine(t.league.who, 'lose', t.league.defense ? 'defense' : t.league.kind) : null
      setSpeech(quote ? { text: quote, cls: t.cls, art: t.art, name: t.league.who, after: true } : null)
      say(
        `${trainerName} defeated ${t.name}! You got ${formatMoney(prize)} for winning${coin ? ' (Amulet Coin: ×2)' : ''}!${expLine}${leagueLine}${rest} KZZZT!`,
      )
    } else {
      setPhase('lost')
      sfxLose()
      bumpStat('trainerLosses')
      // your whole team rests with Chansey (longer the higher their levels) — no scanning till then
      const level = Math.round(myTeam.reduce((sum, p) => sum + p.level, 0) / myTeam.length)
      const seconds = startRest(new Date(), {
        level,
        team: myTeam.map((p) => ({ id: p.form ?? p.id, shiny: Boolean(p.shiny) })),
      })
      // lost in the League: the challenge starts over from the first of the Elite Four — and a title
      // defense lost: the former Champion has the title back, and you're the challenger
      if (t.league?.defense) {
        loseTitle(t.league.region)
        const quote = leaderLine(t.league.who, 'win', 'defense')
        say(
          `${t.league.who} won… ${quote ? `${quote} ` : ''}${t.league.who} is the Champion again — you're the challenger now. Beat the Gyms and the League to win it back! Chansey will take care of your team — rest for ${clock(seconds)}. Zzt.`,
        )
        setTrainer(null)
        return
      }
      const over = t.league && t.league.kind !== 'gym' ? ' Your League challenge starts over.' : ''
      if (over) resetElite(t.league.region)
      say(`${t.name} won… all your Pokémon are out of the fight. Chansey will take care of them — rest for ${clock(seconds)}.${over} Zzt.`)
    }
    setTrainer(null)
  }

  // the Pokémon of yours in a Trainer battle (your team — or your partner alone), as you own them
  const battled = (final) => myTeam.filter((p) => p?.uid && (final?.myParty?.some((f) => f.display?.uid === p.uid) ?? true))

  // Any Trainer battle won — a Trainer met with the DexNav, a Gym Leader, the Elite Four, a
  // Champion, a legendary's trial, Arceus: EXP for your team — every Pokémon in it that's still
  // standing (your partner only if it's in the team), like an Exp. Share. Each gets 9 EXP per
  // level of every Pokémon the Trainer had (×1.5 for the Elite Four, Champions and legendaries;
  // ×1.5 with a Lucky Egg). Your partner levels up and may evolve; a Box Pokémon's evolution waits
  // for the PC.
  const teamExp = (t, final) => {
    const foes = final?.foeParty ?? []
    const big = (t.league && t.league.kind !== 'gym') || t.trial || t.origin
    const base = foes.reduce((sum, f) => sum + (f.level ?? 0) * 9, 0) * (big ? 1.5 : 1)
    if (!base) return ''
    const standing = (p) => final?.myParty?.some((f) => f.display?.uid === p.uid && f.hp > 0) ?? true
    const members = battled(final).filter(standing)
    if (!members.length) return ''
    const notes = []
    const grown = [] // who levelled up: { uid, from, to } — they may learn moves next
    let shared = 0
    for (const p of members) {
      const egg = heldIds(p).some((id) => ITEMS[id]?.effect === 'lucky-egg')
      const amount = Math.round(base * (egg ? 1.5 : 1))
      shared = shared || amount
      const who = partnerName(p)
      if (p.uid === partner.uid) {
        const moveTypes = (myMoves ?? []).map((m) => m.type)
        const gained = gainExp(amount, {
          evolve: (id, level, affection, form) =>
            withForm(dexStats, nextEvolution(dexStats, id, level, { affection, moveTypes, time: timeOfDay() }), form),
        })
        if (gained.evolved) notes.push(`${who} grew to Lv. ${gained.level} and evolved into ${gained.evolved.to}!`)
        else if (gained.levelsGained) notes.push(`${who} grew to Lv. ${gained.level}!`)
        if (gained.levelsGained) grown.push({ uid: p.uid, from: p.level, to: gained.level })
      } else {
        const gained = gainExpOwned(p.uid, amount)
        if (gained.levelsGained) notes.push(`${who} grew to Lv. ${gained.level}!`)
        if (gained.levelsGained) grown.push({ uid: p.uid, from: p.level, to: gained.level })
      }
    }
    sfxExp(0.9)
    if (notes.length) later(sfxLevelUp, 900)
    // then the moves they reach at their new levels (after the win's message has been read)
    if (grown.length) later(() => teamLearns(grown), 6500)
    return ` Your team gained ${shared} EXP${members.length > 1 ? ' each' : ''}!${notes.length ? ` ${notes.join(' ')}` : ''}`
  }

  // Your team's new moves after a Trainer battle's level-ups (lib/moves.js learnOnLevelUp): with a
  // free slot they learn it; with 4 moves already you choose what to forget (askToLearn), one by one
  const teamLearns = async (grown) => {
    const learnedLines = []
    const waiting = []
    for (const { uid, from, to } of grown) {
      const p = findOwned(uid)
      if (!p) continue
      const shape = p.form ?? p.id
      const isPartner = uid === getPartner()?.uid
      // what it knows now: its own moves, or (none saved yet) the ones it battles with at its old level
      const knownMoves = p.moves?.length
        ? await within(loadMoves(p.moves).catch(() => null), 5000)
        : isPartner
          ? myMoves
          : await within(movesAt(shape, from).catch(() => null), 5000)
      const known = (knownMoves ?? []).map((m) => m.id)
      const result = await within(learnOnLevelUp(shape, known, from, to).catch(() => null), 6000)
      if (!result || (!result.learned.length && !result.waiting.length)) continue
      const who = partnerName(p)
      if (result.learned.length) {
        if (isPartner) setPartnerMoves(result.moves)
        else updateOwned(uid, { moves: result.moves })
        learnedLines.push(...result.learned.map((m) => `${who} learned ${m.name}!`))
      }
      if (result.waiting.length) {
        const nowKnown = await within(loadMoves(result.moves).catch(() => null), 5000)
        waiting.push(...result.waiting.map((move) => ({ move, uid, who, known: nowKnown ?? [] })))
      }
    }
    if (learnedLines.length) {
      sfxLearn()
      say(`${learnedLines.join(' ')} Bzzt!`)
    }
    if (waiting.length) later(() => askToLearn(waiting), learnedLines.length ? 2600 : 0)
  }

  // A trial's legendary beaten: it calms down — catch it (any ball)
  const trialWin = (id) => {
    const t = TRIALS[id]
    if (t.reward === 'zygarde') {
      // Zygarde can't be caught — its 10% Forme chooses to join you, with its Mega Stone
      catchNoble(id)
      addCaught({ id: ZYGARDE, form: 10181, species: 'Zygarde', level: 50, moves: [], ability: 'aura-break', ball: 'poke-ball', reward: true, ribbons: [markFor('zygarde')?.id].filter(Boolean) })
      receive({ items: { zygardite: 1 } }, 'Zygarde', 'gift')
      bumpStat('catches')
      later(sfxShiny, 1200)
      return ` The Cells scatter… Zygarde can't be caught — but Bzzt! Its 10% Forme has decided to join you! It hopped into a Poké Ball and went to your PC Box (ability: Aura Break). And it gave you its Mega Stone — the ZYGARDITE! (Aura Break can't Mega Evolve… Zygarde Cells might help. Collect them in Kalos!)`
    }
    calmNoble(id)
    if (t.masterOnly) {
      // only a Master Ball can hold it: Rotom has one
      receive({ items: { 'master-ball': 1 } }, 'Rotom', 'gift')
      return ` ${t.name} is exhausted… but Bzzt! A normal Poké Ball could never hold it. Here — Rotom gives you a MASTER BALL! Tap "Catch ${t.name}!" and throw it!`
    }
    return ` ${t.name} has calmed down… it's looking at you. Tap "Catch ${t.name}!" — ${t.region === 'hisui' ? 'only an Origin Ball can hold it, and Rotom has one!' : 'any ball will do!'}`
  }

  // Arceus beaten in the Hall of Origin: it calms down in its original form — catch it (any ball)
  const originWin = () => {
    calmNoble('origin')
    return ` Arceus has returned to its original form… it's calm now, and it's looking at you. Tap "Catch Arceus!" — only an Origin Ball can hold it, and Rotom has one!`
  }

  // A Gym Leader, the Elite Four or the Champion beaten: a Badge, the next League battle, the crown
  const leagueWin = (t, final) => {
    const { region: where, kind, index, type, badge, rematch } = t.league
    recordLeaderWin(t.league)
    if (kind === 'gate') {
      passGate(where, final ? teamCondition(final) : null)
      later(() => setPhase((p) => (p === 'won' ? 'idle' : p)), 7000)
      return ` Next up: ${leaderOf(where, 'elite', 0).name}! (No healing.)`
    }
    // a Gym rematch: no Badge (you have it) — just the win and the bigger prize
    // (and Training Tickets — train your partner on the PC's Training tab)
    if (kind === 'gym' && rematch) {
      bumpStat('rematchWins')
      beatRematchGym(where, index)
      receive({ items: { [TICKET]: TICKETS_PER_GYM } }, t.league.who ?? t.name, 'prize')
      const tickets = ` And ${TICKETS_PER_GYM} Training Tickets — train ${name} on the PC's Training tab!`
      return index + 1 < 8
        ? ` Rematch won!${tickets} Next in this run: ${leaderOf(where, 'gym', index + 1, starterType()).name}.`
        : ` Rematch won — all 8 Gyms!${tickets} The Pokémon League is open for a rematch run!`
    }
    if (kind === 'gym') {
      const first = !progressOf(league, where).badges[index]
      const tm = first ? tmOf(leaderOf(where, 'gym', index, starterType())) : null
      earnBadge(where, index)
      bumpStat('gymWins')
      setBadgeFx({ type, index, crystal: Boolean(leagueOf(where)?.trials), name: badge, region: where })
      later(sfxShiny, 700)
      later(() => setBadgeFx(null), 4000)
      return ` You got the ${badge}!${tm ? ` And TM ${tm.name} — teach it from your partner's PC page, as often as you like!` : ''}`
    }
    if (kind === 'elite') {
      advanceElite(where, final ? teamCondition(final) : null)
      later(() => setPhase((p) => (p === 'won' ? 'idle' : p)), 7000)
      bumpStat('eliteWins')
      if (rematch) bumpStat('rematchWins')
      const next = index + 1 < 4 ? leaderOf(where, 'elite', index + 1) : leaderOf(where, 'champion', 0)
      const defending = rematch && holdsTitle(league, where)
      return ` Next up: ${index + 1 < 4 ? next.name : defending ? `your title defense — ${next.name} is coming to challenge you, Champion` : `the Champion, ${next.name}`}! (No healing — your team carries on as it is.)`
    }
    // a Champion — and another one waiting (Hoenn: Wallace after Steven; Unova: Iris; Galar: Mustard; Paldea: Nemona)
    if (rematch) bumpStat('rematchWins')
    if (index + 1 < championsOf(where).length) {
      advanceElite(where, final ? teamCondition(final) : null)
      const second = makeLeader({
        region: where,
        kind: 'champion',
        index: index + 1,
        items,
        dexStats,
        starter: starterType(),
        rematch,
        defense: t.league.defense,
      })
      later(() => {
        if (!second) return
        meetTrainer(
          second,
          t.league.defense
            ? `Bzzt?! Another challenger for your title — it's ${second.league.who}! No healing! KZZZT!`
            : `Bzzt?! Wait — someone's here… It's ${second.league.who}! A second Champion challenges you, right now — no healing! KZZZT!`,
          '"Not so fast!"',
        )
        buzzPhone([80, 50, 80, 50, 200])
      }, 3200)
      return ` But wait… footsteps? Zzt…`
    }
    const team = myTeam.map((p) => ({
      uid: p.uid,
      id: p.form ?? p.id,
      name: partnerName(p),
      level: p.level,
      shiny: Boolean(p.shiny),
    }))
    const beat = championsOf(where)
      .slice(0, index + 1)
      .map((c) => c.name)
    const first = !progressOf(league, where).champion
    const defended = Boolean(t.league.defense)
    crownChampion(where, team, beat, defended)
    // the League beaten again (not the first time): a Silver Bottle Cap — Hyper Training on the PC's Training tab
    if (!first) receive({ items: { [BOTTLE_CAP]: 1 } }, t.league.who ?? t.name, 'prize')
    const cap = first ? '' : ` And a SILVER BOTTLE CAP — Hyper Train one of ${name}'s stats on the PC's Training tab!`
    bumpStat('championships')
    // every Pokémon on your team gets this region's Champion Ribbon
    const ribbon = championRibbon(where)
    const given = ribbon ? awardRibbon(myTeam.map((p) => p.uid), ribbon.id) : 0
    if (given) bumpStat('ribbons', given)
    // the Hall of Fame scene, once the win's sunk in
    later(() => setHallFx({ region: where, team, beat, defense: defended, ribbon: given ? ribbon : null }), 1800)
    // the first time: new places open up (Kanto: the Rocket Hideout; Johto: the Bell Tower and the
    // Whirl Islands) — Rotom introduces them once the Hall of Fame is closed (`news`, above)
    return first
      ? ` You're the Champion! Your team enters the Hall of Fame${ribbon ? ` and gets the ${ribbon.name}` : ''}! Next run, the Gyms and Elite Four again — then the former Champion comes to challenge YOU! Zzt!`
      : defended
        ? ` You defended your title — you're still the Champion! Your team enters the Hall of Fame again!${cap}`
        : ` You won the title back — you're the Champion again! Your team enters the Hall of Fame!${cap}`
  }

  const battle = async () => {
    if (phase !== 'found' || !wild) return
    const wildName = wild.name
    setPhase('battle')
    setActing(true)
    sfxBattleStart()
    say(`Go, ${name}!`)
    const foeMoves = await within(wildMoves.current ?? Promise.resolve(null), 4000)
    const start = createBattle({
      partner: {
        name,
        level: partner.level,
        ivs: partner.ivs ?? null,
        evs: partner.evs ?? null,
        types: partnerTypes,
        stats: partnerStats,
        moves: withJudgment(myMoves?.length ? myMoves : basicMoves(partnerTypes), plateType),
        // an exclusive Z-Crystal (Pikashunium Z) does nothing unless its own Pokémon holds it
        items: heldItems.map((item) =>
          item.zType && !zFits(item, partner.id, partner.form)
            ? { ...item, zType: null }
            : item.effect === 'mask' && partner.id !== OGERPON
              ? { ...item, effect: null } // (only Ogerpon can wear its masks)
              : item,
        ),
        megas: megasOf(partner, heldItems, dexStats),
        bond: bondOf(partner, dexStats),
        // Max Soup: its Gigantamax form — or, for Experimentchu, Dynamax (it grows huge as it is)
        // (Experimentchu: its Electric Max Move is its own, Max Sparksurf)
        gmax: holds('max-soup')
          ? (gmaxOf(partner) ?? (special ? { id: null, move: 'Max Sparksurf', type: 'electric', fx: 'voltcrash' } : null))
          : null,
        tera: teraOf(partner, heldItems.find((i) => i.kind === 'tera') ?? null, dexStats),
        stackAll: special,
        isTerapagos: partner.id === TERAPAGOS,
        mastery: holds('seed-of-mastery') && (special || masteryFits(dexStats, partner)),
        shift: shiftOf(partner, dexStats),
        ability: abilityOf(dexStats, partner)?.name ?? null,
        chainBoost: chain.boosts,
      },
      wild: {
        name: wildName,
        level: wild.level,
        types: wild.types,
        stats: wild.stats,
        moves: foeMoves?.length ? foeMoves : basicMoves(wild.types),
        ability: abilityAt(abilityList(dexStats, wild.item.id, wild.form), wild.abilitySlot ?? 1)?.name ?? null,
        // a legendary (a Noble, a roamer, one found with the DexNav): max IVs and EVs in battle
        ...(wild.rarity === 'legendary' ? LEGEND_TRAINING : {}),
      },
      chart,
      mods,
    })
    // a frenzied Noble: twice the HP (a roaming legendary: half again)
    if (wild.noble !== undefined) {
      start.foe.maxHp = Math.round(start.foe.maxHp * (wild.roaming ? ROAM_HP : NOBLE_HP))
      start.foe.hp = start.foe.maxHp
    }
    setFight(start)
    setMegaArmed(null)
    setZArmed(false)
    setGmaxArmed(false)
    setTeraArmed(false)
    setStyleArmed(null)
    setStyleFx(null)
    setCond({ partner: null, wild: null })
    setAbilityFx(null)
    setTeraOn(null)
    setMegaLook(null)
    setGiant(false)
    expShown.current = false
    throwOut(ballOf(partner), partner.shiny)
    experimentchuEnters(partner)
    later(() => document.querySelector('.battle-moves')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 100)
    // Tera Shift (Terapagos): it transforms into its Terastal Form as the battle starts; then
    // abilities that work right away (Intimidate, Pressure…)
    const shifted = teraShift(start)
    const entered = enterBattle(shifted.battle)
    const opening = [...shifted.events, ...entered.events]
    if (opening.length) later(() => setFight(entered.battle), 1200)
    let at = 1200
    for (const event of opening) {
      later(() => showEvent(event), at)
      at += eventDelay(event)
    }
    later(
      () => {
        setActing(false)
        say(`What will ${name} do?`)
      },
      opening.length ? at : 1200,
    )
  }

  // How long one thing that happened in a turn takes to show
  const eventDelay = (event) =>
    event.kind === 'switch' && event.sendOut === 'partner'
      ? Math.max(1500, eventMs(event.text))
      : event.kind === 'switch' && event.text?.includes('armor shatters')
      ? Math.max(2300, eventMs(event.text))
      : event.kind === 'mega'
      ? Math.max(MEGA_DURATION + 400, eventMs(event.text))
      : event.kind === 'gmax'
      ? Math.max(GMAX_DURATION + 400, eventMs(event.text))
      : event.kind === 'style'
      ? Math.max(STYLE_CUT_IN + 150, eventMs(event.text))
      : event.kind === 'tera' || event.kind === 'shift'
      ? Math.max(TERA_DURATION + 300, eventMs(event.text))
      : event.kind === 'bond'
      ? Math.max(BOND_DURATION + 400, eventMs(event.text))
      : event.anim?.maxMove
        ? Math.max(eventMs(event.text), MAX_LENGTH) + 200
      : event.anim
        ? eventMs(event.text) + moveStyle(event.anim).strike
      : event.kind === 'gmax-end'
        ? Math.max(eventMs(event.text), GMAX_END_DURATION + 300)
      : event.kind === 'ally'
        ? Math.max(ALLY_LENGTH + 300, eventMs(event.text))
        : event.zMove
        ? Math.max(zStrikeAt(event) + 1500, eventMs(event.text))
        : event.kind === 'zmove'
          ? Math.max(1700, eventMs(event.text))
          : event.ability
            ? Math.max(ABILITY_POPUP, eventMs(event.text))
            : eventMs(event.text)

  // Show one thing that happened in a turn: the message, HP, a hit, a sound.
  const showEvent = (event) => {
    say(event.text)
    // an ability at work: its pop-up slides out by the Pokémon's name
    if (event.ability) {
      setAbilityFx({ on: event.abilityOn, name: abilityName(event.ability), key: roll() })
      sfxAbility()
      later(() => setAbilityFx((fx) => (fx?.name === abilityName(event.ability) ? null : fx)), ABILITY_POPUP + 300)
    }
    // every move plays its own animation and sound first; what it does shows when it lands
    if (event.anim?.maxMove) {
      // a Max Move / G-Max Move: its own huge animation
      setMaxFx({ anim: event.anim, by: event.by, key: roll() })
      later(() => setMaxFx(null), MAX_LENGTH + 100)
      sfxMaxMove(event.anim)
      later(() => land(event), event.anim.id === 'max-guard' ? 500 : MAX_STRIKE)
      return
    }
    if (event.anim?.plus) {
      // a Mega Evolved Pokémon's Plus Move: a burst of Mega energy and pluses first
      setPlusFx(roll())
      sfxPlus()
      later(() => setPlusFx(null), 1400)
    }
    if (event.anim) {
      const style = moveStyle(event.anim)
      setMoveFx({ anim: event.anim, by: event.by, key: roll(), quake: style.impact === 'quake' })
      later(() => setMoveFx(null), style.length + 100)
      sfxMove(style)
      if (style.travel === 'lunge') {
        setLunge(event.by)
        later(() => setLunge(null), style.strike + 260)
      }
      later(() => land(event), style.strike)
      return
    }
    land(event)
  }

  // …and what it did: HP, a hit, a sound
  const land = (event) => {
    // a Z-Move's damage shows when it strikes, after its build-up
    if (event.zMove) later(() => setHp({ partner: event.hpPartner, wild: event.hpWild }), zStrikeAt(event))
    else setHp({ partner: event.hpPartner, wild: event.hpWild })
    if ('statusPartner' in event) setCond({ partner: event.statusPartner, wild: event.statusWild })
    // a status condition: given, acting up (asleep, frozen, paralyzed, confused, flinching),
    // hurting (burn, poison) or cured
    const statusKind = event.kind === 'status' ? event.status : event.kind === 'cure' ? 'cure' : (event.statusFx ?? event.statusTick)
    if (statusKind) {
      const on = event.statusOn ?? event.recoilOn ?? event.by
      setStatusFx({ on, kind: statusKind, key: roll() })
      sfxStatus(statusKind)
      if (event.kind === 'status') buzzPhone([30, 30, 60])
    }
    // a Trainer battle: a Pokémon switches in
    if (event.kind === 'switch') {
      const info = event.info
      if (event.sendOut === 'partner') {
        activeRef.current = info
        megaRef.current = info.megaId ?? null
        setShown(info)
        throwOut(info.ball, info.shiny)
        experimentchuEnters(info)
        setMegaLook(info.megaId ?? null)
        setGiant(false)
        setTeraOn(info.terastal ?? null)
        later(() => cry(info.megaId ?? info.id, info.speciesId), 850)
        return
      } else if (wild?.sprite && !info.sprite) {
        // Armored Mewtwo falls: its armor shatters, and the original Mewtwo steps out of the flash
        setArmorFx(roll())
        sfxShatter()
        buzzPhone([60, 40, 60, 40, 300])
        later(() => {
          setWild(info)
          setWildLook(null)
          setWildGiant(false)
          setWildTera(null)
        }, 750)
        later(() => cry(info.id, info.speciesId), 1100)
        later(() => setArmorFx(null), 2100)
        return
      } else if (fight?.trainer?.trial && wild?.speciesId === info.speciesId && info.giant) {
        // Eternatus becoming Eternamax: the Dynamax energy floods back in — huge and glowing red
        sfxGigantamax()
        buzzPhone([60, 40, 60, 40, 400])
        setStatFx({ on: 'wild', up: true })
        later(() => {
          setWild(info)
          setWildLook(null)
          setWildGiant(true)
          setWildTera(null)
        }, 600)
        later(() => cry(info.id, info.speciesId, { volume: 1.2 }), 900)
        later(() => setStatFx(null), 1600)
        return
      } else if (fight?.trainer?.trial && wild?.speciesId === info.speciesId) {
        // a legendary changing form mid-battle (Dialga and Palkia leaving their Origin Formes,
        // Zygarde gathering its Cells): a flash of light, no Poké Ball
        sfxShiny()
        buzzPhone([40, 30, 120])
        setStatFx({ on: 'wild', up: true })
        later(() => {
          setWild(info)
          setWildLook(info.megaId ?? null)
          setWildGiant(false)
          setWildTera(info.terastal ?? null)
        }, 350)
        later(() => cry(info.megaId ?? info.id, info.speciesId), 700)
        later(() => setStatFx(null), 1400)
        return
      } else {
        setWild(info)
        setWildLook(info.megaId ?? null)
        setWildGiant(false)
        setWildTera(info.terastal ?? null)
        later(() => cry(info.megaId ?? info.id, info.speciesId), 250)
      }
      sfxThrow()
      return
    }
    // a Trainer's Pokémon's gimmicks
    if (event.by === 'wild' && ['mega', 'gmax', 'gmax-end', 'tera'].includes(event.kind)) {
      if (event.kind === 'mega') {
        sfxMegaEvolve()
        later(() => {
          setWildLook(event.megaId)
          setStatFx({ on: 'wild', up: true })
          cry(event.megaId, wild?.speciesId ?? event.megaId)
        }, 600)
        later(() => setStatFx(null), 1500)
      } else if (event.kind === 'gmax') {
        sfxGigantamax()
        later(() => {
          if (event.formId) setWildLook(event.formId)
          setWildGiant(true)
        }, 600)
      } else if (event.kind === 'gmax-end') {
        sfxGmaxEnd()
        setWildGiant(false)
        setWildLook(event.formId ?? null)
      } else {
        sfxTerastallize()
        later(() => setWildTera(event.teraType), 500)
      }
      buzzPhone([40, 40, 120])
      return
    }
    switch (event.kind) {
      case 'skip':
        if (!event.statusFx) sfxGrumble()
        break
      case 'miss':
      case 'ran':
        sfxRun()
        break
      case 'heal':
        sfxHeal()
        break
      case 'stat-up':
      case 'stat-down':
        sfxStat(event.kind === 'stat-up')
        setStatFx({ on: event.statOn, up: event.kind === 'stat-up' })
        later(() => setStatFx(null), 900)
        break
      case 'faint':
        sfxFaint()
        break
      case 'mega':
        // the Mega Evolution scene: the new form appears when the shell of light bursts
        sfxMegaEvolve()
        setMegaFx({ key: roll(), stone: event.stone })
        buzzPhone([60, 40, 60, 40, 60, 40, 160])
        later(() => {
          setMegaLook(event.megaId)
          buzzPhone([200])
          setStatFx({ on: 'partner', up: true })
        }, MEGA_BURST)
        // the Mega form's cry once it's revealed
        later(() => cry(event.megaId, fighting().speciesId), MEGA_BURST + 350)
        later(() => setStatFx(null), MEGA_BURST + 900)
        later(() => setMegaFx(null), MEGA_DURATION + 100)
        break
      case 'style':
        // Strong / Agile Style: its banner sweeps across, with its sound
        setStyleFx({ style: event.style, key: roll(), cutIn: true })
        later(() => setStyleFx((fx) => (fx ? { ...fx, cutIn: false } : fx)), STYLE_CUT_IN)
        sfxStyle(event.style)
        buzzPhone(event.style === 'strong' ? [120] : [30, 40, 30])
        // it cries out as its face fills the screen (deeper for Strong, quicker for Agile)
        later(() => cry(megaRef.current ?? fighting().id, fighting().speciesId, { volume: 1.2, rate: event.style === 'strong' ? 0.92 : 1.08 }), 380)
        break
      case 'shift':
        // Tera Shift: crystal light gathers and shatters, revealing its Terastal Form
        sfxTerastallize()
        if (event.by === 'wild') {
          // a Trainer's Terapagos
          buzzPhone([40, 40, 120])
          later(() => {
            setWildLook(event.formId)
            setStatFx({ on: 'wild', up: true })
            cry(event.formId, wild?.speciesId ?? event.formId, { volume: 1.2 })
          }, 600)
          later(() => setStatFx(null), 1500)
          break
        }
        if (event.fx === 'form') {
          // a held item's form change: a flash, and it's in its new form
          sfxShiny()
          buzzPhone([40, 40, 120])
          later(() => {
            setMegaLook(event.formId)
            setStatFx({ on: 'partner', up: true })
            cry(event.formId, fighting().speciesId, { volume: 1.2 })
          }, 500)
          later(() => setStatFx(null), 1400)
          break
        }
        setTeraFx({ key: roll(), type: 'stellar' })
        buzzPhone([40, 40, 40, 40, 200])
        later(() => {
          setMegaLook(event.formId)
          buzzPhone([150])
          setStatFx({ on: 'partner', up: true })
          cry(event.formId, fighting().speciesId, { volume: 1.2 })
        }, TERA_BURST)
        later(() => setStatFx(null), TERA_BURST + 900)
        later(() => setTeraFx(null), TERA_DURATION + 100)
        break
      case 'tera':
        // Terastallize: crystal shards gather into a shell that shatters — it's Terastallized
        sfxTerastallize()
        setTeraFx({ key: roll(), type: event.teraType })
        buzzPhone([40, 40, 40, 40, 200])
        later(() => {
          if (event.formId) setMegaLook(event.formId)
          setTeraOn(event.teraType)
          buzzPhone([150])
          setStatFx({ on: 'partner', up: true })
          cry(event.formId ?? megaRef.current ?? fighting().id, fighting().speciesId, { volume: 1.2 })
        }, TERA_BURST)
        later(() => setStatFx(null), TERA_BURST + 900)
        later(() => setTeraFx(null), TERA_DURATION + 100)
        break
      case 'gmax':
        // Gigantamax: the Dynamax clouds roll in, energy pours down, and it bursts out huge
        sfxGigantamax()
        setGmaxFx({ key: roll(), ending: false })
        buzzPhone([80, 50, 80, 50, 300])
        later(() => {
          // (Dynamax: it grows huge as it is — a Mega stays a Mega)
          if (event.formId) setMegaLook(event.formId)
          setGiant(true)
          buzzPhone([300])
          // its Gigantamax roar: its cry, deep and booming
          cry(event.formId ?? megaRef.current ?? fighting().id, fighting().speciesId, { rate: 0.72, echo: true, volume: 1.4 })
        }, GMAX_BURST)
        later(() => setGmaxFx(null), GMAX_DURATION + 100)
        break
      case 'gmax-end':
        // back to normal size
        sfxGmaxEnd()
        setGmaxFx({ key: roll(), ending: true })
        later(() => {
          setGiant(false)
          // (back to its Mega form if it Mega Evolved)
          setMegaLook(event.formId ?? null)
        }, 350)
        later(() => setGmaxFx(null), GMAX_END_DURATION + 100)
        break
      case 'bond':
        // Battle Bond: water swirls up and bursts, revealing Ash-Greninja
        sfxBattleBond()
        setBondFx(roll())
        buzzPhone([60, 40, 60, 40, 200])
        later(() => {
          setMegaLook(event.formId)
          buzzPhone([200])
          setStatFx({ on: 'partner', up: true })
        }, BOND_BURST)
        // Ash-Greninja's cry once it's revealed
        later(() => cry(event.formId, fighting().speciesId, { volume: 1.2 }), BOND_BURST + 300)
        later(() => setStatFx(null), BOND_BURST + 900)
        later(() => setBondFx(null), BOND_DURATION + 100)
        break
      case 'zmove':
        sfxZPower()
        // it cries out as it gathers its Z-Power
        later(() => cry(megaRef.current ?? fighting().id, fighting().speciesId, { volume: 1.2 }), 250)
        buzzPhone([40, 30, 40, 30, 200])
        setZFlash(event.moveType)
        later(() => setZFlash(null), 1300)
        break
      case 'throw':
        sfxThrow()
        setBallFx((fx) => ({ ...fx, stage: 'throw', shake: 0 }))
        break
      case 'shake':
        sfxBallShake()
        setBallFx((fx) => ({ ...fx, stage: 'shake', shake: event.shake }))
        break
      case 'caught':
        sfxCaught()
        buzzPhone([40, 60, 40])
        setBallFx((fx) => ({ ...fx, stage: 'caught' }))
        break
      case 'escape':
        sfxBreakFree()
        setBallFx((fx) => ({ ...fx, stage: 'break' }))
        later(() => setBallFx(null), 700)
        break
      case 'ally':
        // Zacian or Zamazenta dashes in from your side and strikes the foe
        // (in their Crowned forms: Crowned Sword, Crowned Shield)
        setAllyFx({ id: event.ally.form ?? event.ally.id, key: roll() })
        later(() => cry(event.ally.form ?? event.ally.id, event.ally.id, { volume: 1.1 }), 150)
        later(() => {
          setHit('wild')
          sfxHit(3)
          buzzPhone([30, 20, 120])
        }, ALLY_STRIKE)
        later(() => setHit(null), ALLY_STRIKE + 450)
        later(() => setAllyFx(null), ALLY_LENGTH)
        break
      case 'move': {
        // a Z-Move lands with its type's own animation
        const on = event.recoilOn ?? (event.by === 'partner' ? 'wild' : 'partner')
        if (event.zMove) {
          const fx = event.zEffect ?? event.moveType
          setZEffect({ type: fx, key: roll() })
          later(() => setZEffect(null), (SIGNATURE_Z[fx]?.length ?? 2100) + 200)
          sfxZMove(fx)
          later(() => {
            setHit(on)
            later(() => setHit(null), 450)
          }, zStrikeAt(event))
          break
        }
        setHit(on)
        if (!event.statusTick) sfxHit(event.crit ? Math.max(2, event.m) : event.m)
        later(() => setHit(null), 450)
        break
      }
      default:
    }
  }

  // Your turn: a move (index) or { run: true }.
  const choose = (action) => {
    if (!fight || acting || fight.over) return
    setBagOpen(false)
    // a live battle with a friend: your choice waits for theirs (see submitLive)
    if (fight.pvp) {
      if (action.run || action.itemId || action.ballId) return
      if (action.move !== undefined) action = { move: action.move, mega: megaArmed, z: zArmed, gmax: gmaxArmed, tera: teraArmed }
      setMegaArmed(null)
      setZArmed(false)
      setGmaxArmed(false)
      setTeraArmed(false)
      setStyleArmed(null)
      setPartyOpen(false)
      submitLive(action)
      return
    }
    if (action.itemId) {
      if (!spendItem(action.itemId)) return
      action = { item: ITEMS[action.itemId], target: action.target }
    }
    if (action.ballId) {
      if (wild.noble !== undefined) return
      if (!spendItem(action.ballId)) return
      setBallFx({ id: action.ballId, stage: 'ready', shake: 0 })
      lastBall.current = action.ballId
      action = { ball: { ...ITEMS[action.ballId], bonus: ballBonus(action.ballId, ITEMS[action.ballId].bonus, ballCtx()) } }
    }
    if (action.move !== undefined) action = { ...action, mega: megaArmed, z: zArmed, gmax: gmaxArmed, tera: teraArmed, style: styleArmed }
    setMegaArmed(null)
    setZArmed(false)
    setGmaxArmed(false)
    setTeraArmed(false)
    setStyleArmed(null)
    if (action.switchTo !== undefined) setPartyOpen(false)
    const { battle: next, events } = resolveTurn(fight, action)
    setFight(next)
    setActing(true)
    let at = 0
    for (const event of events) {
      later(() => showEvent(event), at)
      at += eventDelay(event)
    }
    later(() => {
      // a berry or Focus Sash it used up is gone
      if (next.over && !next.trainer && next.me.used?.length) consumeHeld(next.me.used)
      // (Agile Style: its blue afterimages stay for its second move)
      if (!next.me.agileBonus) setStyleFx(null)
      if (next.over) {
        setMegaLook(null)
        setGiant(false)
        setTeraOn(null)
      }
      if (next.over && next.trainer) {
        finishTrainer(next.over === 'won', next)
        return
      }
      if (next.over === 'ran') {
        setFight(null)
        setActing(false)
        setPhase('idle')
        setWild(null)
        setHp({ partner: 100, wild: 100 })
        say('Got away safely! Bzzt!')
        bumpStat('runs')
        breakChain('You ran.')
      } else if (next.over) {
        // the DexNav chain grows with every win or catch (keeping Moxie-like boosts); a loss breaks it
        if (next.over === 'lost') breakChain('Your partner fainted.')
        else saveChain({ region, partner: partnerKey, count: chain.count + 1, boosts: next.me.chainBoost ?? {} })
        finish(next.over !== 'lost', next.over === 'caught' ? next.foe : null, next.goldRush ?? 0)
      }
      else {
        setActing(false)
        const who = next.trainer ? next.me.name : name
        if (next.needSwitch) {
          setPartyOpen(true)
          say(`${next.myParty.find((f) => f.hp <= 0 && f === next.myParty[next.myIndex])?.name ?? who} can’t fight anymore! Choose your next Pokémon! Zzt!`)
        } else say(next.me.agileBonus ? `Agile Style! Choose ${who}’s second move — before the foe can act! Zzt!` : `What will ${who} do?`)
      }
    }, at)
  }

  // The battle is over: win / lose, EXP, level up, new moves, evolution.
  // `caught`: the wild Pokémon's battle state, when it was caught.
  const finish = (won, caught = null, goldRush = 0) => {
    const wildName = wild.name
    if (legendEncounter(wild)) later(() => setBattleMusic(region), 2500) // (after the win / loss jingle)
    const exp = Math.round(battleExp(wild, won) * (holds('lucky-egg') ? 1.5 : 1))
    setActing(false)
    setFight(null)
    battleEmotion(won)
    if (caught) {
      setPhase('won')
      bumpStat('catches')
      if (wild.shiny) bumpStat('shinyCatches')
      addCaught({
        id: wild.item.id,
        form: wild.form,
        species: wildName,
        level: wild.level,
        moves: caught.moves.map((m) => m.id),
        shiny: Boolean(wild.shiny),
        abilitySlot: wild.abilitySlot,
        ball: lastBall.current,
        affection: caughtAffection(lastBall.current),
      })
      later(() => playPokemonCry({ id: wild.item.id, form: wild.form }), 1700)
      say(`Gotcha! ${wildName} was caught! It’s been sent to your PC Box. Bzzt-bzzt!`)
    } else if (won) {
      setPhase('won')
      sfxWin()
      later(() => playPokemonCry(partner), 900)
      // (G-Max Gold Rush: more money for each time it was used, up to 3)
      const prize = battlePrize(wild) * (holds('amulet-coin') ? 2 : 1) * (1 + Math.min(3, goldRush))
      receive({ money: prize }, null, 'prize')
      bumpStat('wildWins')
      bumpStat('foesDefeated')
      if (wild.roaming) {
        // a roaming legendary beaten: it's worn out — catch it now (any ball)
        calmNoble(wild.noble)
        say(`${name} beat the roaming ${wildName}! You got ${formatMoney(prize)}! It's worn out and can't run — tap "Catch ${wildName}!" and throw any ball! KZZT!`)
      } else if (wild.noble !== undefined) {
        // a Noble calmed: it's yours to catch now (any ball), and it won't battle you again
        calmNoble(wild.noble)
        // the last of the five: a new place on the map
        if (typeof wild.noble === 'number' && NOBLES.every((_, i) => i === wild.noble || nobles[i]))
          later(
            () =>
              newsFlash({
                text: `Bzzt?! Rotom's picking up something strange atop Mount Coronet… A new location has been spotted: the HALL OF ORIGIN! It's on your Hisui map now. Something enormous is waiting there… KZZZT!`,
                tag: 'New location',
                title: 'Hall of Origin',
                sub: 'Atop Mount Coronet · Hisui',
                art: [{ src: artworkUrl(493), fallback: `${SPRITES}/493.png` }],
                silhouette: true,
                go: 'Show me on the map!',
                pick: 'origin',
                quake: true,
              }),
            7000,
          )
        say(
          `${name} calmed the Noble ${wildName}! You got ${formatMoney(prize)}! It's waiting for you — tap "Catch ${wildName}!" and throw an Origin Ball. KZZT!`,
        )
      } else say(`${name} defeated the wild ${wildName}! You got ${formatMoney(prize)}! Bzzt!`)
    } else {
      setPhase('lost')
      sfxLose()
      bumpStat('wildLosses')
      say(`${name} fainted… Zzt. Don’t worry, it still learned something!`)
    }
    later(() => {
      const before = partner
      // evolving on a level-up: by level, bond, day or night, or a Fairy-type move (Sylveon)
      const moveTypes = (myMoves ?? []).map((m) => m.type)
      const gained = gainExp(exp, {
        evolve: (id, level, affection, form) =>
          withForm(dexStats, nextEvolution(dexStats, id, level, { affection, moveTypes, time: timeOfDay() }), form),
      })
      // keep showing the old Pokémon until the evolution scene reveals the new one
      if (gained.evolved) setShown({ id: before.form ?? before.id, name })
      sfxExp(0.9)
      const grew = gained.levelsGained ? ` ${name} grew to Lv. ${gained.level}!` : ''
      if (!won) {
        const seconds = startRest()
        say(`${name} gained ${exp} EXP.${grew} Chansey will take care of it — rest for ${clock(seconds)}. Zzt.`)
      } else
        say(
          `${name} gained ${exp} EXP.${grew}${wild.roaming ? ` ${wildName} is worn out — tap "Catch ${wildName}!" and throw any ball!` : wild.noble !== undefined ? ` The Noble ${wildName} is calm now — tap "Catch ${wildName}!" and throw an Origin Ball!` : ''}`,
        )
      if (gained.levelsGained) later(sfxLevelUp, 950)

      // new moves from the levels it just reached (as its new species, if it evolved)
      const now = getPartner()
      const learning = gained.levelsGained
        ? learnOnLevelUp(now.form ?? now.id, now.moves ?? myMoves?.map((m) => m.id) ?? [], before.level, gained.level).catch(() => null)
        : null
      const announceMoves = async () => {
        const result = await within(learning ?? Promise.resolve(null), 5000)
        if (!result || (!result.learned.length && !result.waiting.length)) return
        const who = partnerName(getPartner())
        if (result.learned.length) {
          setPartnerMoves(result.moves)
          sfxLearn()
          setNewMoves(result.learned)
          say(`${result.learned.map((m) => `${who} learned ${m.name}!`).join(' ')} Bzzt!`)
        }
        // all 4 slots full: you pick what to forget, one new move at a time
        if (result.waiting.length) later(() => askToLearn(result.waiting), result.learned.length ? 2600 : 0)
      }

      if (gained.evolved) {
        later(() => {
          setPhase('evolving')
          setEvolution({ fromId: before.form ?? before.id, from: gained.evolved.from, to: gained.evolved.to })
          bumpStat('evolutions')
          say(`What? ${name} is evolving! Bzzt-bzzt!`)
          buzzPhone([60, 60, 60, 60, 200])
          sfxEvolveCharge(3.4)
        }, 2600)
        later(() => {
          sfxEvolveDone()
          setEvolution((e) => e && { ...e, done: true })
          setShown(null)
          later(() => playPokemonCry(getPartner() ?? before), 1300)
          say(`Congratulations! ${name} evolved into ${gained.evolved.to}! KZZZT!`)
        }, 6100)
        later(() => {
          setPhase('idle')
          setEvolution(null)
          setWild(null)
          announceMoves()
        }, 9800)
      } else if (learning) later(announceMoves, 2600)
      // after a win, your partner sometimes picks up something it spotted
      if (won) later(() => maybePartnerFind(partnerName(getPartner()), 0.2), 5600)
    }, 2300)
  }

  // Rotom's pop-up shows: its sound (and a Pokémon's cry), and Rotom's line says it too
  const showingNews = broadcast && !hallFx ? broadcast.key : null
  useEffect(() => {
    if (!showingNews || !broadcast) return
    if (broadcast.sound === 'legendary') {
      // (a legendary's new location — any news with a place to show on the map — rumbles hard)
      if (broadcast.quake ?? Boolean(broadcast.pick)) rumblePhone()
      else buzzPhone([60, 40, 60, 40, 300])
      sfxEncounter('legendary')
    } else if (broadcast.sound === 'shiny') {
      buzzPhone([60, 40, 60, 40, 300])
      sfxShiny()
    }
    if (broadcast.cry) later(() => playPokemonCry({ id: broadcast.cry }), 500)
    say(broadcast.text)
  }, [showingNews]) // eslint-disable-line react-hooks/exhaustive-deps

  // A legendary you've beaten is waiting (even after reopening the app): you're taken to it — its
  // region, then it's there on the field, ready for your ball
  useEffect(() => {
    if (!catchKey || runRegion || region !== catchRegion) return undefined
    if (phase !== 'idle' || fight || trainer || broadcast || resting || !dexStats || !items || learning) return undefined
    const timer = setTimeout(() => meetCalmNoble(catchKey), 1200)
    return () => clearTimeout(timer)
  }, [catchKey, catchRegion, region, phase, fight, trainer, broadcast, resting, dexStats, items, learning]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- Live battles with a friend ----------
  // A challenge accepted (Trainer page → Friends): both Trainers battle live, each on their own phone.
  // Both teams at Lv. 50 with max stats; each turn both choose, then the faster move goes first.
  // The one who accepted hosts it: their game plays each turn (lib/friends.js: matches/{id}).
  const live = useRef(null) // { id, role, step, other, otherName, hostUid, guestUid, state (host), mine, done }
  const [liveWait, setLiveWait] = useState(null) // waiting for your friend: { since, joined }
  const [forfeitArmed, setForfeitArmed] = useState(false)
  const liveFns = useRef(null)
  const liveStart = useFriends().live
  const strip = (b) => ({ ...b, chart: null })
  // (whose choice the next step needs: after a knock-out, just whoever sends in their next Pokémon)
  const iChoose = (view) => !(view.needSwitch || view.foeNeedSwitch) || view.needSwitch
  const theyChoose = (view) => !(view.needSwitch || view.foeNeedSwitch) || view.foeNeedSwitch

  const endLive = () => {
    if (live.current) live.current.done = true
    live.current = null
    setLiveWait(null)
    setForfeitArmed(false)
    writePref('liveMatch', null)
  }

  // a live battle's Pokémon: the Trainer's team member at Lv. 50, max stats
  const liveSpec = async (raw) => {
    // (its types as this game knows them — a team sent before its Pokédex data was saved says Normal)
    const m = { ...raw, types: dexStats?.types?.[raw.shape] ?? dexStats?.types?.[raw.speciesId] ?? raw.types }
    const spec = maxOut(await trainerSpec(m, 'poke-ball'))
    return { ...spec, display: { ...spec.display, id: m.shape, level: PVP_LEVEL, ball: 'poke-ball' } }
  }

  // Start (or, after reopening the Adventure, rejoin) a live battle: `l` = { id, role, friend, resume }
  const startLive = async (l) => {
    const who = l.friend?.name || 'Your friend'
    const t = { key: roll(), cls: 'ace', art: trainerArt(l.friend?.gender), title: 'Friend', name: who, team: [], ball: 'poke-ball', friend: l.friend, live: true }
    setMapOpen(false)
    setRegionOpen(false)
    setNearby([])
    setLastFrom('map')
    setTrainer(t)
    setPhase('battle')
    setActing(true)
    setPartyOpen(false)
    setBagOpen(false)
    writePref('liveMatch', { id: l.id, role: l.role, friend: l.friend })
    const intro = l.resume ? null : new Promise((done) => later(done, VERSUS_LENGTH))
    if (!l.resume) {
      setVersus({ key: roll(), defending: false, leader: { art: t.art, title: 'Live battle', name: who } })
      sfxVersus()
      buzzPhone([30, 40, 30, 400, 150])
      later(() => setVersus(null), VERSUS_LENGTH)
    }
    say(l.resume ? `Back to your live battle with ${who}! Bzzt!` : `A live battle with ${who}! Every Pokémon at Lv. ${PVP_LEVEL}, at its very best. Bzzt!`)
    const fail = (text) => {
      endLive()
      setTrainer(null)
      setFight(null)
      setPhase('idle')
      setActing(false)
      say(text)
    }
    try {
      let match = await readMatch(l.id)
      if (!match) return fail(`Bzzt… That battle with ${who} is gone. Challenge them again from the Friends tab! Zzt.`)
      const ids = { hostUid: match.host, guestUid: match.guest, other: l.role === 'host' ? match.guest : match.host }
      let state = match.state
      let opening = match.events ?? []
      if (match.status === 'over') return fail(`That battle with ${who} is already over. Zzt.`)
      if (l.role === 'host' && !state) {
        // you host it: both teams, and the battle starts
        const mine = await Promise.all(match.hostTeam.map(liveSpec))
        const theirs = await Promise.all(match.guestTeam.map(liveSpec))
        if (!mine.length || !theirs.length) return fail('Bzzt… a team went missing. Challenge them again! Zzt.')
        const created = createBattle({
          team: mine,
          trainer: { name: match.guestName || who, title: 'Friend', team: theirs },
          chart,
          mods: {},
          pvp: { host: match.hostName || trainerName, guest: match.guestName || who },
        })
        const shifted = teraShift(created)
        const entered = enterBattle(shifted.battle)
        state = entered.battle
        opening = [...shifted.events, ...entered.events]
        await writeMatch(l.id, { status: 'live', step: 0, state: strip(state), events: opening })
        match = { ...match, step: 0 }
      } else if (l.role === 'guest') {
        // you join it: Rotom tells the host you're here, then waits for the battle to start
        if (!l.resume) await sendChoice(l.id, 0, { joined: true }).catch(() => null)
        for (let tries = 0; !state && tries < 90; tries++) {
          await new Promise((done) => setTimeout(done, 1500))
          if (live.current === false) return undefined // (left the Adventure)
          match = await readMatch(l.id).catch(() => match)
          if (match?.status === 'over') return fail(`That battle with ${who} is already over. Zzt.`)
          state = match?.state ?? null
          opening = match?.events ?? []
        }
        if (!state) return fail(`${who} didn't start the battle… Try again later! Zzt.`)
      }
      if (intro) await intro
      const hostView = { ...state, chart }
      const view = l.role === 'host' ? hostView : flipBattle(hostView)
      live.current = { id: l.id, role: l.role, step: match.step ?? 0, otherName: who, ...ids, state: hostView, mine: null, done: false, joined: l.role === 'guest' }
      setFight(view)
      setMegaArmed(null)
      setZArmed(false)
      setGmaxArmed(false)
      setTeraArmed(false)
      setStyleArmed(null)
      setStyleFx(null)
      setAbilityFx(null)
      setHp({ partner: hpPct(view.me), wild: hpPct(view.foe) })
      setCond({ partner: view.me.status ?? null, wild: view.foe.status ?? null })
      setMegaLook(view.me.megaUsed ? view.me.mega.id : null)
      setGiant(Boolean(view.me.dynamax))
      setTeraOn(view.me.terastal ?? null)
      setWildLook(view.foe.megaUsed ? view.foe.mega.id : null)
      setWildGiant(Boolean(view.foe.dynamax))
      setWildTera(view.foe.terastal ?? null)
      activeRef.current = view.me.display
      setShown(view.me.display)
      expShown.current = false
      throwOut(view.me.display.ball, view.me.display.shiny)
      setWild(view.foe.display)
      if (!l.resume) say(`${view.pvp.guest} sent out ${view.foe.species}! Go, ${view.me.species}!`)
      later(() => playPokemonCry({ id: view.foe.display.speciesId, form: view.foe.display.form }), 400)
      later(() => document.querySelector('.battle-moves')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 100)
      const events = l.resume ? [] : (l.role === 'host' ? opening : opening.map(flipEvent))
      let at = l.resume ? 300 : 1200
      for (const event of events) {
        later(() => showEvent(event), at)
        at += eventDelay(event)
      }
      later(() => liveFns.current.afterStep(view), at)
    } catch {
      fail(`Bzzt… Rotom lost the connection to ${who}'s battle. Check your internet and challenge them again! Zzt.`)
    }
    return undefined
  }

  // After a step: the battle's over, or you choose (a move, a switch — or your next Pokémon after a
  // knock-out), or only your friend chooses (their next Pokémon) and you wait
  const afterStep = (view) => {
    if (!live.current) return
    if (view.over) {
      finishTrainer(view.over === 'won', view)
      return
    }
    if (!iChoose(view)) {
      submitLive(null)
      return
    }
    setActing(false)
    if (view.needSwitch) {
      setPartyOpen(true)
      say(`${view.me.name} can’t fight anymore! Choose your next Pokémon! Zzt!`)
    } else say(`What will ${view.me.species} do? ${live.current.otherName} is choosing too… Zzt!`)
  }

  // A step happened (you see it from your side): play it, then what's next
  const playStep = (view, events) => {
    setLiveWait(null)
    setFight(view)
    setActing(true)
    let at = 0
    for (const event of events) {
      later(() => liveFns.current.showEvent(event), at)
      at += eventDelay(event)
    }
    later(() => liveFns.current.afterStep(view), at)
  }

  // Your choice for the next step (or none: only your friend chooses) — then wait for theirs
  const submitLive = (action) => {
    const l = live.current
    if (!l) return
    setActing(true)
    setLiveWait({ since: nowMs(), joined: l.joined })
    say(action ? `Waiting for ${l.otherName} to choose… Bzzt!` : `${l.otherName} is choosing their next Pokémon… Zzt.`)
    if (l.role === 'host') {
      l.mine = action ?? {}
      later(() => liveFns.current.hostTick(), 200)
    } else {
      const send = () =>
        sendChoice(l.id, l.step + 1, action)
          .then(() => later(() => liveFns.current.guestTick(), 800))
          .catch(() => !l.done && later(send, 2000))
      if (action) send()
      else later(() => liveFns.current.guestTick(), 800)
    }
  }

  // The host: once your friend has chosen (if they need to), play the step and save it for them
  const hostTick = async () => {
    const l = live.current
    if (!l || l.done || l.role !== 'host' || !l.mine) return
    const choice = await readChoice(l.id, l.other).catch(() => null)
    if (live.current !== l || l.done) return
    if (choice && !l.joined) {
      l.joined = true
      setLiveWait((w) => w && { ...w, joined: true })
    }
    const fresh = choice?.step === l.step + 1
    let result
    if (choice?.action?.forfeit && choice.step >= l.step) {
      const over = { ...l.state, over: 'won' }
      result = { battle: over, events: [{ by: 'wild', kind: 'info', text: `${l.otherName} forfeited the battle!`, hpPartner: hpPct(over.me), hpWild: hpPct(over.foe), m: 1 }] }
      result.battle.forfeit = true
    } else if (!theyChoose(l.state) || fresh) {
      result = resolveTurn(l.state, { ...l.mine, foe: theyChoose(l.state) ? choice.action : {} })
    } else {
      later(() => liveFns.current.hostTick(), 1500)
      return
    }
    const next = result.battle
    l.step += 1
    l.state = next
    l.mine = null
    const step = l.step
    const save = () =>
      writeMatch(l.id, {
        step,
        state: strip(next),
        events: result.events,
        status: next.over ? 'over' : 'live',
        winner: next.over ? (next.over === 'won' ? l.hostUid : l.guestUid) : '',
      }).catch(() => !l.done && live.current === l && l.step === step && later(save, 2000))
    save()
    liveFns.current.playStep(next, result.events)
  }

  // The other player: wait for the host's game to play the step
  const guestTick = async () => {
    const l = live.current
    if (!l || l.done || l.role !== 'guest') return
    const peek = await readMatch(l.id, ['step', 'status']).catch(() => null)
    if (live.current !== l || l.done) return
    if (!peek || !(peek.step > l.step)) {
      later(() => liveFns.current.guestTick(), 1500)
      return
    }
    const match = await readMatch(l.id).catch(() => null)
    if (!match?.state || live.current !== l || l.done) {
      later(() => liveFns.current.guestTick(), 1500)
      return
    }
    l.step = match.step
    const view = flipBattle({ ...match.state, chart })
    l.state = { ...match.state, chart }
    if (match.state.forfeit) view.forfeit = true
    liveFns.current.playStep(view, (match.events ?? []).map(flipEvent))
  }

  // Forfeit (tap twice): your friend wins
  const forfeitLive = () => {
    const l = live.current
    if (!l || !fight) return
    if (!forfeitArmed) {
      setForfeitArmed(true)
      later(() => setForfeitArmed(false), 3000)
      return
    }
    l.done = true
    const lost = { ...fight, over: 'lost', forfeit: true }
    if (l.role === 'host') {
      const hostOver = { ...l.state, over: 'lost', forfeit: true }
      writeMatch(l.id, {
        step: l.step + 1,
        state: strip(hostOver),
        events: [{ by: 'partner', kind: 'info', text: `${hostOver.pvp.host} forfeited the battle!`, hpPartner: hpPct(hostOver.me), hpWild: hpPct(hostOver.foe), m: 1 }],
        status: 'over',
        winner: l.guestUid,
      }).catch(() => null)
    } else sendChoice(l.id, l.step + 1, { forfeit: true }).catch(() => null)
    finishTrainer(false, lost)
  }

  useEffect(() => {
    liveFns.current = { afterStep, playStep, hostTick, guestTick, showEvent, submitLive }
  })
  // waiting a long time: maybe they left — say so (they can still come back)
  const [waitAway, setWaitAway] = useState(false)
  useEffect(() => {
    if (!liveWait) return undefined
    const timer = setInterval(() => setWaitAway(waitedLong(liveWait.since)), 5000)
    return () => {
      clearInterval(timer)
      setWaitAway(false)
    }
  }, [liveWait])

  useEffect(() => {
    if (!liveStart || lockRegion || trainer || fight || learning || !dexStats || !items || !chart) return undefined
    if (!['idle', 'won', 'lost', 'nothing'].includes(phase)) return undefined
    const timer = setTimeout(() => {
      const l = takeLive()
      if (l && cloudUid()) startLive(l)
    }, 600)
    return () => clearTimeout(timer)
  }, [liveStart, lockRegion, trainer, fight, learning, dexStats, items, chart, phase]) // eslint-disable-line react-hooks/exhaustive-deps

  // Back in the Adventure with a live battle still going (you left it, or reloaded): rejoin it
  useEffect(() => {
    if (!dexStats || !items || !chart || fight || trainer || liveStart || live.current) return undefined
    const saved = readPref('liveMatch', null)
    if (!saved?.id || !cloudUid()) return undefined
    const timer = setTimeout(() => startLive({ ...saved, resume: true }), 800)
    return () => clearTimeout(timer)
  }, [dexStats, items, chart]) // eslint-disable-line react-hooks/exhaustive-deps
  // (leaving the Adventure: stop waiting — it's picked up again when you come back)
  useEffect(
    () => () => {
      if (live.current) live.current.done = true
      live.current = false
    },
    [],
  )

  // A new move with all 4 slots full: ask which to forget.
  // In the League: straight on to its next battle — after a win, and when you come back (the app
  // reopens here) — the next of the Elite Four, or the Champion. No maps, no walking away.
  useEffect(() => {
    if (!runRegion || region !== runRegion) return undefined
    if (trainer || fight || phase !== 'idle' || resting || !dexStats || !items || learning) return undefined
    const timer = setTimeout(() => {
      const { kind, index } = leagueStep(progressOf(league, runRegion).elite)
      challenge(kind, index)
    }, 1200)
    return () => clearTimeout(timer)
  }, [runRegion, region, trainer, fight, phase, resting, dexStats, items, learning]) // eslint-disable-line react-hooks/exhaustive-deps

  // (a queue entry: a move for your partner — after a wild battle — or { move, uid, who, known }
  // for any of your team — after a Trainer battle)
  const learnEntry = (entry) =>
    entry?.move
      ? { ...entry, isPartner: entry.uid === getPartner()?.uid }
      : { move: entry, uid: getPartner()?.uid, who: partnerName(getPartner()), known: null, isPartner: true }
  const askToLearn = (queue) => {
    if (!queue.length) return setLearning(null)
    setLearning(queue)
    later(() => document.querySelector('.learn')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100)
    sfxLearn()
    const { move, who } = learnEntry(queue[0])
    say(`${who} wants to learn ${move.name}! But ${who} already knows 4 moves. Pick a move to forget — or keep them all. Zzt?`)
  }
  const forget = (forgottenId) => {
    const [entry, ...rest] = learning
    const { move: incoming, uid, who, known, isPartner } = learnEntry(entry)
    if (forgottenId) {
      const knownMoves = isPartner ? (known ?? myMoves ?? []) : (known ?? [])
      const old = knownMoves.find((m) => m.id === forgottenId)
      const saved = isPartner ? getPartner().moves : findOwned(uid)?.moves
      const current = saved?.length ? saved : knownMoves.map((m) => m.id)
      const ids = current.map((id) => (id === forgottenId ? incoming.id : id))
      if (isPartner) setPartnerMoves(ids)
      else updateOwned(uid, { moves: ids })
      sfxLearn()
      setNewMoves([incoming])
      say(`1, 2 and… poof! ${who} forgot ${old?.name ?? 'a move'}… and learned ${incoming.name}! Bzzt!`)
    } else {
      sfxRun()
      say(`${who} did not learn ${incoming.name}. Zzt.`)
    }
    setLearning(null)
    if (rest.length) later(() => askToLearn(rest), 2400)
  }

  const expNeed = expToNext(partner.level)
  const struggling = Boolean(fight) && fight.me.moves.every((m) => m.ppLeft === 0)
  // the types shown under each name, as they change in battle: Terastallized → its Tera type; Mega
  // Evolved (or another form) → that form's types; Arceus with a Plate → its Plate's type
  const formTypes = (id) => (id ? (dexStats?.types[id] ?? null) : null)
  const myTypes = teraOn ? [teraOn] : (formTypes(megaLook) ?? shown?.types ?? partnerTypes)
  const foeTypes = wildTera ? [wildTera] : (formTypes(wildLook) ?? wild?.types ?? [])
  const showWild = wild && phase !== 'idle' && phase !== 'scanning' && phase !== 'nothing' && phase !== 'evolving'
  // a frenzied Pokémon — a Hisui Noble, Arceus in the Hall of Origin, a frenzied trial's legendary
  // (Giratina, Ho-Oh, Lugia) — has a dark aura around it until it's calmed (or faints, or is in a ball)
  // your Pokémon in battle at max affection: it hops with excitement (little hearts)
  const inBattle = shown?.uid ? (findOwned(shown.uid) ?? partner) : partner
  const excited = Boolean(fight) && !fight.over && hp.partner > 0 && (inBattle?.affection ?? 0) >= MAX_AFFECTION
  const frenzied =
    showWild &&
    !wild.calmed &&
    hp.wild > 0 &&
    !(ballFx && ['throw', 'shake', 'caught'].includes(ballFx.stage)) &&
    (typeof wild.noble === 'number' ||
      Boolean(trainer?.origin) ||
      (Boolean(trainer?.trial) && trialFrenzied(trainer.trial) && (wild.speciesId ?? wild.item?.id) === TRIALS[trainer.trial]?.species))

  return (
    <div className="adventure">
      {/* Rotom's legendary news (over everything, like Ask Rotom) */}
      {broadcast && !hallFx && <RotomNews key={broadcast.key} news={broadcast} onGo={showNewsPlace} onClose={closeBroadcast} />}
      {teleportFx && <span key={teleportFx} className="teleport-flash" aria-hidden="true" />}
      {mapOpen && !busy && (
        <WorldMap regions={REGIONS} current={region} partner={partner} time={daytime} disabled={busy} onTravel={travel} />
      )}
      {regionOpen && !mapOpen && !busy && (
        <RegionMap
          key={`${region}:${mapFocus ?? ''}`}
          focus={mapFocus}
          region={region}
          starter={starterType()}
          regionName={regionName}
          league={league}
          partner={partner}
          time={daytime}
          resting={resting}
          disabled={!ready || !items}
          onChallenge={(kind, index) => {
            setRegionOpen(false)
            setMapFocus(null)
            challenge(kind, index)
          }}
          onScan={() => {
            setRegionOpen(false)
            setMapFocus(null)
            scan()
          }}
          onWorldMap={openMap}
        />
      )}

      {/* The field: wild Pokémon top-right, your partner (from behind) bottom-left */}
      <div className={`field is-${phase}${(mapOpen || regionOpen) && !busy ? ' is-hidden' : ''}${zEffect && ['ground', 'rock', 'fighting'].includes(zEffect.type) ? ' is-quaking' : ''}${zEffect?.type === 'pikashunium' ? ' is-thundering' : ''}${moveFx?.quake ? ' is-rumbling' : ''}`}>
        {!busy && phase !== 'found' && phase !== 'trainer' && (
          <button
            type="button"
            className="field__map"
            onClick={openRegion}
            data-sfx="off"
            aria-label={`Open the ${regionName} map`}
            hidden={Boolean(lockRegion)}
          >
            🗺 Map
          </button>
        )}
        <span className="field__region">
          {regionName}
          {/* your device's clock: some Pokémon only evolve by day or at night */}
          <span className="field__daytime" title="Some Pokémon evolve only by day or at night">
            {daytime === 'day' ? '☀ Day' : '☾ Night'}
          </span>
          {chain.count > 0 && (
            <span className="field__chain" title={`DexNav chain: shiny ×${chainShiny(chain.count).toFixed(1)}`}>
              ⛓ {chain.count}
            </span>
          )}
        </span>

        <RegionScene region={region} time={daytime} />
        {zFlash && <span className="field__zflash" style={{ '--type-color': typeStyle(zFlash).background }} aria-hidden="true" />}
        {fight?.me.dynamax && <DynamaxSky />}
        {moveFx && <MoveEffect anim={moveFx.anim} by={moveFx.by} playKey={moveFx.key} />}
        {maxFx && <GMaxMoveEffect anim={maxFx.anim} by={maxFx.by} playKey={maxFx.key} />}
        {teraOn && <TeraAura type={teraOn} />}
        {fight && <StatusEffects cond={cond} fx={statusFx} />}
        {plusFx && (
          <div key={plusFx} className="plus-burst" aria-hidden="true">
            {Array.from({ length: 10 }, (_, i) => (
              <span key={i} style={{ '--a': `${i * 36}deg`, '--d': `${(i % 3) * 60}ms` }}>
                +
              </span>
            ))}
          </div>
        )}
        {styleFx?.cutIn && (
          <StyleCutIn
            key={styleFx.key}
            style={styleFx.style}
            art={artwork(megaLook ?? shown?.id ?? look, myShiny)}
            fallback={artwork(shown?.speciesId ?? partner.id, myShiny)}
            name={name}
          />
        )}
        {teraFx && <TeraEffect playKey={teraFx.key} type={teraFx.type} />}
        {gmaxFx && <GigantamaxEffect playKey={gmaxFx.key} ending={gmaxFx.ending} />}
        {allyFx && (
          <img key={allyFx.key} className="ally-strike" src={battleSprite(allyFx.id)} alt="" aria-hidden="true" />
        )}
        {zEffect && <ZMoveEffect type={zEffect.type} playKey={zEffect.key} />}
        {bondFx && <BattleBondEffect playKey={bondFx} />}
        {(wild?.shiny || myShiny) && <ShinySparkles burstKey={shinyBurst} />}
        {sendOut && <SendOutEffect playKey={sendOut.key} ball={sendOut.ball} gender={gender} />}
        {versus && (
          <VersusScene
            key={versus.key}
            trainerName={versus.defending ? `Champion ${trainerName || 'You'}` : trainerName}
            partnerArt={artwork(battleLook, partner.shiny)}
            partnerFallback={artwork(partner.id, partner.shiny)}
            partnerName={name}
            leader={versus.leader}
          />
        )}
        {armorFx && <ArmorShatter key={armorFx} />}
        {expIntro && (
          <div key={expIntro} className="exp-intro" role="alert">
            <span className="exp-intro__tape" aria-hidden="true" />
            <b>⚠ EXPERIMENTCHU joins the battle!</b>
            <small>Warning: an illegal experiment — Subject 026. Handle with care. Bzzt!</small>
          </div>
        )}
        {hallFx && <HallOfFameScene {...hallFx} onClose={() => setHallFx(null)} />}
        {badgeFx && (
          <div className="badge-get" aria-live="polite">
            {badgeFx.type === 'champion' ? (
              <span className="badge-get__crown" aria-hidden="true">
                👑
                {badgeFx.ribbon && <RibbonIcon id={badgeFx.ribbon} size={64} />}
              </span>
            ) : (
              <BadgeIcon type={badgeFx.type} index={badgeFx.index} crystal={badgeFx.crystal} region={badgeFx.region} size={96} />
            )}
            <b>{badgeFx.name}</b>
          </div>
        )}
        {megaFx && <MegaEvolveEffect playKey={megaFx.key} icon={megaFx.stone ? itemSprite(megaFx.stone) : null} />}

        {resting && !busy && (
          <div className="rest" aria-live="polite">
            <img className="rest__chansey" src={front(CHANSEY)} alt="Chansey" crossOrigin="anonymous" />
            {partner.restTeam?.length > 1 ? (
              <span className="rest__team">
                {partner.restTeam.map((m, i) => (
                  <img key={i} src={front(m.id, m.shiny)} alt="" crossOrigin="anonymous" style={{ animationDelay: `${i * -0.5}s` }} />
                ))}
              </span>
            ) : (
              <img className="rest__partner" src={front(look, partner.shiny)} alt="" crossOrigin="anonymous" />
            )}
            <span className="rest__hearts" aria-hidden="true">
              <span>💗</span>
              <span>💗</span>
              <span>💗</span>
            </span>
            <span className="rest__timer">
              Healing… <b>{clock(left)}</b>
            </span>
            <span className="rest__bar">
              <span style={{ width: `${100 - (left / (partner.restTotal ?? restSeconds(partner.level))) * 100}%` }} />
            </span>
            {(bag.items.revive > 0 || bag.items['max-revive'] > 0) && (
              <button type="button" className="rest__revive" onClick={revive}>
                <img src={itemSprite(bag.items.revive > 0 ? 'revive' : 'max-revive')} alt="" width="30" height="30" />
                Use a {bag.items.revive > 0 ? 'Revive' : 'Max Revive'} (×{bag.items.revive > 0 ? bag.items.revive : bag.items['max-revive']})
              </button>
            )}
          </div>
        )}

        {phase === 'scanning' && dexNav && (
          <DexNavScan
            key={dexNav.key}
            region={region}
            regionName={regionName}
            time={daytime}
            critters={dexNav.critters}
            target={dexNav.target}
            path={dexNav.path}
            chain={dexNav.chain}
            trainers={dexNav.trainers}
          />
        )}

        {phase === 'trainer' && trainer && (
          <span className={`field__trainer${trainer.trial || trainer.origin ? ' is-pokemon' : ''}`} aria-label={trainer.name}>
            <TrainerSprite cls={trainer.cls} art={trainer.art} size={trainer.art ? 106 : 96} />
            {speech && !speech.after && <SpeechBubble who={speech.name} text={speech.text} />}
          </span>
        )}
        {phase === 'won' && speech?.after && (
          <span className="field__trainer is-beaten" aria-label={speech.name}>
            <TrainerSprite cls={speech.cls} art={speech.art} size={speech.art ? 106 : 96} />
            <SpeechBubble who={speech.name} text={speech.text} />
          </span>
        )}
        {showWild && (
          <>
            {ballFx && (
              <img
                key={`${ballFx.id}-${ballFx.stage}-${ballFx.shake}`}
                className={`field__ball is-${ballFx.stage}`}
                src={itemSprite(ballFx.id)}
                alt=""
                width="30"
                height="30"
                aria-hidden="true"
              />
            )}
            {ballFx?.stage === 'caught' && (
              <span className="field__stars" aria-hidden="true">
                ✦✦✦
              </span>
            )}
            <div className="field__box field__box--wild">
              {abilityFx?.on === 'wild' && <AbilityPopup key={abilityFx.key} who={wild.name} name={abilityFx.name} side="wild" />}
              <span className="field__name">
                {wild.name}
                {fight && cond.wild && <StatusBadge status={cond.wild} />}
                {wild.activeTime && (
                  <span className="field__when" title={wild.activeTime === 'night' ? 'Comes out at night' : 'Comes out by day'}>
                    {wild.activeTime === 'night' ? '☾' : '☀'}
                  </span>
                )}
                {caughtExactly(dexProgress, wild.item.id, wild.form) && (
                  <img className="field__owned" src={itemSprite('poke-ball')} alt="Caught before" title="Caught (in your Pokédex)" width="30" height="30" />
                )}
                {wild.noble !== undefined ? (
                  <span className="field__rare is-noble">
                    {wild.noble === 'origin'
                      ? '✦ The Original One · calm'
                      : TRIALS[wild.noble]
                        ? `✦ ${TRIALS[wild.noble].title} · calm`
                        : wild.roaming
                          ? wild.calmed
                            ? '✦ Roaming · worn out'
                            : '✦ Roaming legendary'
                        : wild.calmed
                          ? '♛ Noble · calm'
                          : '♛ Noble · frenzied'}
                  </span>
                ) : (
                  wild.rarity !== 'normal' && <span className="field__rare">{wild.rarity === 'legendary' ? '★ Legendary' : '★ Rare'}</span>
                )}
              </span>
              <span className="field__lv">Lv. {wild.level}</span>
              {fight?.trainer && <PartyBalls party={fight.foeParty} />}
              <TypeChips types={foeTypes} />
              <HpBar value={hp.wild} />
            </div>
            {fight?.foe?.zBoost && hp.wild > 0 && (
              <span className="field__zaura is-wild" style={{ '--z': typeStyle(fight.foe.zBoost).background }} aria-hidden="true" />
            )}
            {frenzied && (
              <span className="field__aura" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            )}
            <img
              key={wildLook ?? wild.shape}
              className={`field__wild${frenzied ? ' is-frenzied' : ''}${wildGiant ? ' is-giant-foe' : ''}${wildTera ? ' is-tera-foe' : ''}${fight && cond.wild === 'frz' ? ' is-frozen' : ''}${still.wild ? ' is-still' : ''}${wild.shiny ? ' is-shiny' : ''}${hit === 'wild' ? ' is-hit' : ''}${lunge === 'wild' ? ' is-lunge' : ''}${hp.wild === 0 ? ' is-fainted' : ''}${statFx?.on === 'wild' ? (statFx.up ? ' is-up' : ' is-down') : ''}${ballFx && ['throw', 'shake', 'caught'].includes(ballFx.stage) ? ' is-in-ball' : ''}${ballFx?.stage === 'break' ? ' is-out-of-ball' : ''}`}
              src={wild.sprite ?? front(wildLook ?? wild.shape, wild.shiny)}
              onLoad={onSprite('wild')}
              style={{ ...sizeStyle(stillSize(spriteHeight(heights, wild.item.id, false), still.wild)), ...(wildTera ? { '--tera-glow': typeStyle(wildTera === 'stellar' ? 'fairy' : wildTera).background } : {}) }}
              alt={wild.name}
              crossOrigin="anonymous"
              onError={(event) => {
                if (!event.currentTarget.src.endsWith('.png')) event.currentTarget.src = artworkUrl(wildLook ?? wild.shape)
              }}
            />
          </>
        )}

        {phase === 'evolving' && evolution ? (
          <div className={`evolve${evolution.done ? ' is-done' : ''}`} aria-live="polite">
            <img src={front(evolution.done ? look : evolution.fromId, partner.shiny)} alt="" crossOrigin="anonymous" />
          </div>
        ) : waiting ? (
          <TrainerStanding gender={gender} label={trainerName} />
        ) : (
          <>
          {/* after its Z-Move: its Z-Power's aura, in its crystal's color, for the rest of the battle */}
          {fight?.me?.zBoost && hp.partner > 0 && (
            <span className="field__zaura is-partner" style={{ '--z': typeStyle(fight.me.zBoost).background }} aria-hidden="true" />
          )}
          {excited && (
            <span className="field__excite" aria-hidden="true">
              <span>♥</span>
              <span>♥</span>
              <span>♥</span>
            </span>
          )}
          <img
            key={megaLook ?? shown?.id ?? look}
            className={`field__partner${excited ? ' is-excited' : ''}${cond.partner === 'frz' ? ' is-frozen' : ''}${styleFx ? ` is-${styleFx.style}-style` : ''}${still.partner ? ' is-still' : ''}${sendOut ? ' is-sending' : ''}${myShiny ? ' is-shiny' : ''}${giant ? ' is-giant' : ''}${teraOn ? ' is-tera' : ''}${hit === 'partner' ? ' is-hit' : ''}${lunge === 'partner' ? ' is-lunge' : ''}${hp.partner === 0 ? ' is-fainted' : ''}${statFx?.on === 'partner' ? (statFx.up ? ' is-up' : ' is-down') : ''}`}
            src={back(megaLook ?? shown?.id ?? (fight ? battleLook : look), myShiny)}
            onLoad={onSprite('partner')}
            style={giant ? GIANT_STYLE : sizeStyle(stillSize(spriteHeight(heights, shown?.speciesId ?? partner.id, true), still.partner, true))}
            alt={shown?.name ?? name}
            crossOrigin="anonymous"
            onError={(event) => {
              // no back sprite: use the front one
              // no animated back sprite (some Gigantamax forms): the still one; then the front
              const id = megaLook ?? shown?.id ?? look
              const src = event.currentTarget.src
              if (src.includes('/showdown/back/')) event.currentTarget.src = `${SPRITES}/back/${myShiny ? 'shiny/' : ''}${id}.png`
              else if (src.includes('/back/')) event.currentTarget.src = front(id, myShiny)
            }}
          />
          </>
        )}

        {waiting ? (
          <div className="field__box field__box--partner field__box--me">
            <span className="field__name">{trainerName}</span>
            <span className="field__lv">Trainer</span>
            <span className="party-balls" aria-label={`${myTeam.length} Pokémon`}>
              {myTeam.map((p) => (
                <img key={p.uid ?? p.id} className="party-ball-icon" src={itemSprite(ballOf(p))} alt="" width="18" height="18" />
              ))}
            </span>
          </div>
        ) : (
        <div className="field__box field__box--partner">
          {abilityFx?.on === 'partner' && <AbilityPopup key={abilityFx.key} who={shown?.name ?? name} name={abilityFx.name} side="partner" />}
          <span className="field__name">
            {shown?.name ?? name} {!fight?.trainer && <span title={mood.label}>{mood.emoji}</span>}
            {fight && cond.partner && <StatusBadge status={cond.partner} />}
          </span>
          <span className="field__lv">Lv. {shown?.level ?? partner.level}</span>
          {fight?.trainer && <PartyBalls party={fight.myParty} />}
          <TypeChips types={myTypes} />
          <HpBar value={hp.partner} />
          <span className="exp-bar" aria-label={`EXP ${partner.exp} of ${expNeed}`}>
            <b>EXP</b>
            <span className="exp-bar__track">
              <span style={{ width: `${Math.min(100, (partner.exp / expNeed) * 100)}%` }} />
            </span>
          </span>
        </div>
        )}
      </div>

      {/* How your bond and mood show in battle right now (a live battle: none of it — a fair fight) */}
      {fight?.pvp ? (
        <div className="bond is-live">
          <span>⚔️ Live battle</span>
          <span>All Lv. {PVP_LEVEL}</span>
          <span>Max stats</span>
        </div>
      ) : (
        <div className={`bond is-${mods.tone}`}>
          <span>
            {mood.emoji} {mood.label}
          </span>
          <span>Crit {Math.round(mods.crit * 100)}%</span>
          <span>Speed {mods.speed >= 1 ? '+' : '−'}{Math.abs(Math.round((mods.speed - 1) * 100))}%</span>
          {mods.disobey > 0 && <span className="is-bad">May disobey</span>}
        </div>
      )}

      <p className="adventure__line" aria-live="polite" onClick={narration.skip}>
        {narration.shown}
      </p>

      {newMoves.length > 0 && !learning && phase !== 'battle' && (
        <button type="button" className="new-moves" onClick={() => setNewMoves([])} aria-label="New moves learned — tap to close">
          <span className="new-moves__title">New move{newMoves.length > 1 ? 's' : ''}!</span>
          {newMoves.map((m) => (
            <MoveCard key={m.id} move={m} />
          ))}
        </button>
      )}

      {learning ? (
        <div className="learn" role="group" aria-label={`Learn ${learnEntry(learning[0]).move.name}`}>
          <span className="learn__title">{learnEntry(learning[0]).who} · New move</span>
          <MoveCard move={learnEntry(learning[0]).move} isNew />
          <span className="learn__title">Forget one of these?</span>
          <div className="learn__known">
            {(learnEntry(learning[0]).known ?? myMoves ?? []).map((m) => (
              <button key={m.id} type="button" className="learn__forget" onClick={() => forget(m.id)}>
                <MoveCard move={m} />
                <span className="learn__x">Forget</span>
              </button>
            ))}
          </div>
          <button type="button" className="adventure__run learn__skip" onClick={() => forget(null)}>
            Don’t learn {learnEntry(learning[0]).move.name}
          </button>
        </div>
      ) : phase === 'battle' ? (
        <div className="battle-moves" role="group" aria-label={`${name}’s moves`}>
          {fight?.pvp && liveWait && (
            <p className="live-wait" role="status">
              <span className="live-wait__dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              {liveWait.joined ? `Waiting for ${trainer?.name ?? 'your friend'}…` : `Waiting for ${trainer?.name ?? 'your friend'} to join…`}
              {waitAway && <small>They may have left — keep waiting, or Forfeit.</small>}
            </p>
          )}
          {(fight?.me.moves ?? []).map((base, i) => {
            // in Z mode, moves of the Z-Crystal's type show their Z-Move; the others wait
            const zReady = zArmed && canZ(fight, base)
            // Gigantamaxed: its moves are Max Moves (and its G-Max Move)
            // Terastallized (or about to): Tera Blast / Tera Starstorm show their new type
            const teraUser = fight?.me.terastal ? fight.me : teraArmed && canTera(fight) ? { ...fight.me, terastal: fight.me.tera.type } : null
            // (a Z-Move takes over a Max Move for its turn)
            const dynamaxNow = fight?.me.dynamax || (gmaxArmed && canGmax(fight))
            const zMove = zReady ? { ...zMoveFor(zCrystalOf(fight.me), base), ppLeft: base.ppLeft, pp: base.pp } : null
            const move = zReady
              ? fight.me.stackAll && dynamaxNow
                ? maxZMove(zMove)
                : zMove
              : fight?.me.dynamax || (gmaxArmed && canGmax(fight))
                ? { ...maxMoveOf(teraUser ? teraMove(base, teraUser) : base, fight.me.gmax), ppLeft: base.ppLeft, pp: base.pp }
                : teraUser
                  ? teraMove(base, teraUser)
                  : base
            const hint = EFFECT_HINT(effectiveness(chart, move, wild?.types ?? []), move)
            // Mega Evolved (or about to): its damaging moves are Plus Moves
            const plus =
              (fight?.me.megaUsed || (megaArmed !== null && canMega(fight))) &&
              move.power > 0 &&
              move.category !== 'status' &&
              (fight.me.stackAll || (!zReady && !fight.me.dynamax && !(gmaxArmed && canGmax(fight))))
            // a move its Tera Type boosts glows (Stellar: its Stellar moves), with the boost
            const teraBoost =
              teraUser && move.category !== 'status' && move.power > 0
                ? teraUser.terastal === 'stellar'
                  ? move.type === 'stellar' && stabOf(teraUser, 'stellar')
                  : move.type === teraUser.terastal && stabOf(teraUser, move.type)
                : null
            const outOfPp = move.ppLeft === 0
            return (
              <button
                key={base.id}
                type="button"
                className={`move${zReady ? ' is-z' : ''}${fight?.me.dynamax || gmaxArmed ? ' is-max' : ''}${teraBoost ? ` is-tera-boost${teraUser.terastal === 'stellar' ? ' is-stellar' : ''}` : ''}${styleArmed && !zReady ? ` is-${styleArmed}-style` : ''}${plus ? ' is-plus' : ''}`}
                style={{ ...typeStyle(move.type), '--tera-glow': TERA_COLORS[teraUser?.terastal]?.[0] ?? '#7fd8ff' }}
                aria-label={`${move.name}, ${move.type}, ${move.category === 'status' ? 'status move' : `power ${move.power}`}, PP ${move.ppLeft} of ${move.pp}${hint ? `, ${hint[2]}` : ''}`}
                onClick={() => choose({ move: i })}
                disabled={acting || fight?.needSwitch || (outOfPp && !struggling) || (zArmed && !zReady)}
              >
                <span className="move__name">
                  {move.name}
                  {plus && <span className="move__plus">+</span>}
                </span>
                <span className="move__meta">
                  <CategoryIcon category={move.category} size={14} />
                  <span className="move__type">{move.type}</span>
                  <span>{move.category === 'status' ? 'Status' : `Pow ${move.power}`}</span>
                </span>
                <span className="move__foot">
                  <span className={`move__pp${outOfPp ? ' is-out' : ''}`}>
                    PP {move.ppLeft}/{move.pp}
                  </span>
                  {styleArmed && !zReady && move.power > 0 && (
                    <span className={`move__style is-${styleArmed}`}>{styleArmed === 'strong' ? '×1.5' : '×0.75 ×2'}</span>
                  )}
                  {plus && <span className="move__style is-plus">Plus ×{PLUS_BOOST}</span>}
                  {teraBoost && (
                    <span className="move__tera" aria-label={`Tera boost ×${teraBoost}`}>
                      <img src={TERA_ORB} alt="" width="13" height="13" />×{teraBoost}
                    </span>
                  )}
                </span>
                {hint && (
                  <span className={`move__hint ${hint[1]}`} aria-hidden="true">
                    {hint[0]}
                  </span>
                )}
              </button>
            )
          })}
          {bagOpen && (
            <div className="battle-bag" role="group" aria-label="Bag">
              <span className="battle-bag__title">Bag · Medicine</span>
              {HEALS.filter((id) => bag.items[id]).map((id) => (
                <button
                  key={id}
                  type="button"
                  className="bag-item"
                  onClick={() => choose({ itemId: id })}
                  disabled={acting || !fight || fight.me.hp >= fight.me.maxHp}
                >
                  <img src={itemSprite(id)} alt="" width="30" height="30" />
                  <span>
                    {ITEMS[id].name}{' '}
                    <small>{ITEMS[id].heal === Infinity ? (ITEMS[id].cures ? 'Full HP + cures' : 'Full HP') : `+${ITEMS[id].heal} HP`}</small>
                  </span>
                  <small>×{bag.items[id]}</small>
                </button>
              ))}
              {!HEALS.some((id) => bag.items[id]) && (
                <p className="battle-bag__empty">No Potions! Get some at the Poké Mart. Zzt.</p>
              )}
              {fight && fight.me.hp >= fight.me.maxHp && HEALS.some((id) => bag.items[id]) && (
                <p className="battle-bag__empty">{name}’s HP is full.</p>
              )}
              {/* Revive / Max Revive: bring back a fainted Pokémon on your team (it takes your turn) */}
              {fight && (fight.myParty?.length ?? 0) > 1 && (
                <>
                  <span className="battle-bag__title">Bag · Revive</span>
                  {!REVIVES.some((id) => bag.items[id]) ? (
                    <p className="battle-bag__empty">No Revives! Get some at the Poké Mart. Zzt.</p>
                  ) : !fight.myParty.some((f) => f.hp <= 0) ? (
                    <p className="battle-bag__empty">No one on your team has fainted.</p>
                  ) : (
                    fight.myParty.map((f, i) =>
                      f.hp > 0
                        ? null
                        : REVIVES.filter((id) => bag.items[id]).map((id) => (
                            <button
                              key={`${i}-${id}`}
                              type="button"
                              className="bag-item"
                              onClick={() => choose({ itemId: id, target: i })}
                              disabled={acting}
                            >
                              <img src={itemSprite(id)} alt="" width="30" height="30" />
                              <span>
                                {ITEMS[id].name} → {f.display?.name ?? f.name}{' '}
                                <small>{ITEMS[id].revive >= 1 ? 'All its HP' : 'Half its HP'}</small>
                              </span>
                              <small>×{bag.items[id]}</small>
                            </button>
                          )),
                    )
                  )}
                </>
              )}
              {CURE_ITEMS.some((id) => bag.items[id]) && (
                <>
                  <span className="battle-bag__title">Bag · Status medicine</span>
                  {CURE_ITEMS.filter((id) => bag.items[id]).map((id) => {
                    const helps = fight && (ITEMS[id].cures.includes(fight.me.status) || (ITEMS[id].cures.includes('confusion') && fight.me.confused > 0))
                    return (
                      <button key={id} type="button" className="bag-item" onClick={() => choose({ itemId: id })} disabled={acting || !helps}>
                        <img src={itemSprite(id)} alt="" width="30" height="30" />
                        <span>
                          {ITEMS[id].name} <small>{helps ? 'Cures it!' : 'No status to cure'}</small>
                        </span>
                        <small>×{bag.items[id]}</small>
                      </button>
                    )
                  })}
                </>
              )}
              <span className="battle-bag__title">Bag · Poké Balls</span>
              {fight?.trainer ? (
                <p className="battle-bag__empty">You can’t catch a Trainer’s Pokémon! Zzt.</p>
              ) : wild?.noble !== undefined ? (
                <p className="battle-bag__empty">
                  {wild.roaming
                    ? 'It’s too strong — no ball will work! Beat it first. Zzt!'
                    : 'It’s in a frenzy — no ball will work! Beat it to calm it down. Zzt!'}
                </p>
              ) : (
                ballsFor(region)
                  .filter((id) => bag.items[id] && id !== ORIGIN_BALL)
                  .map((id) => {
                    const bonus = ballBonus(id, ITEMS[id].bonus, ballCtx())
                    return (
                      <button key={id} type="button" className="bag-item" onClick={() => choose({ ballId: id })} disabled={acting || !fight}>
                        <img src={itemSprite(id)} alt="" width="30" height="30" />
                        <span>
                          {ITEMS[id].name}{' '}
                          <small>{ITEMS[id].master ? 'Always catches' : bonus === 1 ? '' : `×${Math.round(bonus * 100) / 100} catch`}</small>
                        </span>
                        <small>×{bag.items[id]}</small>
                      </button>
                    )
                  })
              )}
              {!fight?.trainer && wild && wild.noble === undefined && !ballsFor(region).some((id) => bag.items[id] && id !== ORIGIN_BALL) && (
                <p className="battle-bag__empty">
                  {region === 'hisui'
                    ? 'No Hisui Poké Balls! Only Hisui’s own balls work here — get some at the Poké Mart. Zzt.'
                    : 'No Poké Balls! Get some at the Poké Mart. Zzt.'}
                </p>
              )}
            </div>
          )}
          {fight && !fight.over && (canMega(fight) || hasZ(fight) || canGmax(fight) || canTera(fight) || canStyle(fight)) && (
            <div className="battle-moves__power">
              {canStyle(fight) && (
                <div className="style-btns">
                  {['strong', 'agile'].map((style) => (
                    <button
                      key={style}
                      type="button"
                      className={`power-btn power-btn--${style}${styleArmed === style ? ' is-on' : ''}`}
                      onClick={() => setStyleArmed((on) => (on === style ? null : style))}
                      disabled={acting}
                      aria-pressed={styleArmed === style}
                    >
                      <StyleIcon style={style} />
                      {style === 'strong' ? 'Strong Style' : 'Agile Style'}
                    </button>
                  ))}
                </div>
              )}
              {canTera(fight) && (
                <button
                  type="button"
                  className={`power-btn power-btn--tera${teraArmed ? ' is-on' : ''}${fight.me.tera.type === 'stellar' ? ' is-stellar' : ''}`}
                  onClick={() => setTeraArmed((on) => !on)}
                  disabled={acting}
                  aria-pressed={teraArmed}
                >
                  <TeraIcon size={30} />
                  {teraArmed ? `Terastallize (${teraName(fight.me.tera.type)}): on — pick a move` : 'Terastallize'}
                </button>
              )}
              {canGmax(fight) && (
                <button
                  type="button"
                  className={`power-btn power-btn--gmax${gmaxArmed ? ' is-on' : ''}`}
                  onClick={() => {
                    setGmaxArmed((on) => !on)
                    // (Mega Evolution or Gigantamax — not both, except Experimentchu)
                    if (!fight.me.stackAll) setMegaArmed(null)
                  }}
                  disabled={acting}
                  aria-pressed={gmaxArmed}
                >
                  <img src={itemSprite('dynamax-band')} alt="" width="30" height="30" />
                  {(() => {
                    const word = fight.me.gmax.id ? 'Gigantamax' : 'Dynamax'
                    return gmaxArmed ? `${word}: on — pick a move` : word
                  })()}
                </button>
              )}
              {canMega(fight) &&
                fight.me.megas.map((option, index) => (
                  <button
                    key={option.id}
                    type="button"
                    className={`power-btn power-btn--mega${megaArmed === index ? ' is-on' : ''}`}
                    onClick={() => {
                      setMegaArmed((on) => (on === index ? null : index))
                      // (Mega Evolution or Gigantamax — not both, except Experimentchu)
                      if (!fight.me.stackAll) setGmaxArmed(false)
                    }}
                    disabled={acting}
                    aria-pressed={megaArmed === index}
                  >
                    <img src={itemSprite(option.stone)} alt="" width="30" height="30" />
                    {megaArmed === index
                      ? `${fight.me.megas.length > 1 ? `Mega ${option.variant ?? ''}`.trim() : 'Mega Evolve'}: on — pick a move`
                      : fight.me.megas.length > 1
                        ? `Mega Evolve ${option.variant ?? index + 1}`
                        : 'Mega Evolve'}
                  </button>
                ))}
              {hasZ(fight) && (
                <button
                  type="button"
                  className={`power-btn power-btn--z${zArmed ? ' is-on' : ''}`}
                  onClick={() => setZArmed((on) => !on)}
                  disabled={acting}
                  aria-pressed={zArmed}
                >
                  <img src={itemSprite(zCrystalOf(fight.me).id)} alt="" width="30" height="30" />
                  {zArmed ? 'Z-Move: on — pick a move' : 'Z-Move'}
                </button>
              )}
            </div>
          )}
          {fight?.trainer && (partyOpen || fight.needSwitch) && (
            <div className="party-panel" role="group" aria-label="Your Pokémon">
              <span className="battle-bag__title">{fight.needSwitch ? 'Choose your next Pokémon!' : 'Switch Pokémon (takes your turn)'}</span>
              {fight.myParty.map((f, i) => (
                <button
                  key={i}
                  type="button"
                  className={`party-row${i === fight.myIndex ? ' is-active' : ''}${f.hp <= 0 ? ' is-fainted' : ''}`}
                  onClick={() => choose({ switchTo: i })}
                  disabled={acting || f.hp <= 0 || i === fight.myIndex}
                >
                  <img src={`${SPRITES}/${f.display?.shiny ? 'shiny/' : ''}${f.display?.id ?? 0}.png`} alt="" width="40" height="40" />
                  <span className="party-row__name">
                    {f.name} <small>Lv. {f.level}</small>
                  </span>
                  <HpBar value={hpPct(f)} />
                  <small className="party-row__state">{f.hp <= 0 ? 'Fainted' : i === fight.myIndex ? 'In battle' : f.status ? f.status.toUpperCase() : ''}</small>
                </button>
              ))}
            </div>
          )}
          <div className="battle-moves__bottom">
            {fight?.trainer && (
              <button
                type="button"
                className="adventure__run battle-moves__run"
                onClick={() => setPartyOpen((open) => !open)}
                disabled={acting || !fight || fight.needSwitch || ableIn(fight.myParty).length < 2}
                aria-expanded={partyOpen}
              >
                {partyOpen ? 'Close' : 'Pokémon'}
              </button>
            )}
            <button
              type="button"
              className="adventure__run battle-moves__run"
              onClick={() => {
                setBagOpen((open) => !open)
                later(() => document.querySelector('.battle-bag')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50)
              }}
              disabled={acting || !fight || Boolean(fight.pvp)}
              aria-expanded={bagOpen}
            >
              {bagOpen ? 'Close bag' : 'Bag'}
            </button>
            {fight?.pvp ? (
              <button
                type="button"
                className={`adventure__run battle-moves__run${forfeitArmed ? ' is-forfeit' : ''}`}
                onClick={forfeitLive}
                disabled={(acting && !liveWait) || fight.over}
              >
                {forfeitArmed ? 'Tap again to forfeit' : 'Forfeit'}
              </button>
            ) : (
              <button
                type="button"
                className="adventure__run battle-moves__run"
                onClick={() => choose({ run: true })}
                disabled={acting || !fight || Boolean(fight.trainer)}
              >
                Run
              </button>
            )}
          </div>
        </div>
      ) : (mapOpen || regionOpen) && !busy ? null : (
        <div className="adventure__actions">
          {phase === 'found' && wild && (
            <div className="dexnav-info" aria-label="DexNav">
              {chain.count > 0 && (
                <span className="dexnav-chip is-chain">
                  ⛓ Chain {chain.count} · Shiny ×{chainShiny(chain.count).toFixed(1).replace(/\.0$/, '')}
                </span>
              )}
              {wild.hidden && (
                <span className="dexnav-chip is-hidden">
                  ★ Hidden ability: {abilityName(abilityAt(abilityList(dexStats, wild.item.id, wild.form), 3)?.name)}
                </span>
              )}
              {wild.eggMove && <span className="dexnav-chip is-egg">🥚 Egg move: {wild.eggMove}</span>}
              {Object.entries(chain.boosts ?? {}).some(([, n]) => n > 0) && (
                <span className="dexnav-chip is-boost">
                  ▲ Kept from the chain:{' '}
                  {Object.entries(chain.boosts)
                    .filter(([, n]) => n > 0)
                    .map(([stat, n]) => `${STAT_LABEL[stat] ?? stat} +${n}`)
                    .join(', ')}
                </span>
              )}
            </div>
          )}
          {phase === 'found' && nearby.length > 0 && (
            <div className="trainers-nearby" aria-label="Trainers nearby">
              <span className="battle-bag__title">Trainers nearby — tap to battle</span>
              {nearby.map((t) => (
                <button key={t.key} type="button" className="trainer-chip" onClick={() => meetTrainer(t)} data-sfx="off">
                  <TrainerSprite cls={t.cls} size={40} />
                  <span>
                    <b>{t.name}</b>
                    <small>{t.team.length} Pokémon</small>
                  </span>
                </button>
              ))}
            </div>
          )}
          {phase === 'trainer' && trainer ? (
            <div className="trainer-prep">
              <div className="trainer-prep__head">
                <TrainerSprite cls={trainer.cls} art={trainer.art} size={64} />
                <div>
                  <b>{trainer.name}</b>
                  <span className="trainer-prep__balls" aria-label={`${trainer.team.length} Pokémon`}>
                    {trainer.origin && <small>{trainer.team.length} forms · Lv. {trainer.team[0].level}</small>}
                    {!trainer.origin && trainer.team.map((m, i) => (
                      <img key={i} className="party-ball-icon" src={itemSprite(trainer.ball ?? TRAINER_BALL[trainer.cls] ?? 'poke-ball')} alt="" width="18" height="18" />
                    ))}
                  </span>
                  <small>
                    {trainer.friend ? 'Friendly battle — no prize, nothing to lose' : `Win: ${formatMoney(prizeOf(trainer))}`}
                    {trainer.league?.rematch
                      ? ' · Rematch'
                      : trainer.league?.badge
                        ? ` & the ${trainer.league.badge}`
                        : ''}
                  </small>
                </div>
              </div>
              <span className="battle-bag__title">{trainerName}’s team</span>
              <div className="trainer-prep__team">
                {myTeam.map((p) => {
                  // in the League: how it stands after the last battle (no healing)
                  const was = trainer.league && trainer.league.kind !== 'gym' ? progressOf(league, trainer.league.region).team?.[p.uid] : null
                  const pct = was ? Math.round(was.hp * 100) : null
                  return (
                    <span key={p.uid ?? p.id} className={`trainer-prep__member${pct === 0 ? ' is-fainted' : ''}`}>
                      <img src={`${SPRITES}/${p.shiny ? 'shiny/' : ''}${p.form ?? p.id}.png`} alt="" width="48" height="48" />
                      <small>
                        <img className="ball-icon" src={itemSprite(ballOf(p))} alt="" width="14" height="14" /> {partnerName(p)} · Lv. {p.level}
                      </small>
                      {was && (
                        <span className="trainer-prep__hp" title="HP carried over from the last League battle">
                          <span style={{ width: `${pct}%`, background: pct > 50 ? '#3fb950' : pct > 20 ? '#f2b400' : '#e3350d' }} />
                          <small>{pct === 0 ? 'Fainted' : `HP ${pct}%${was.status ? ` · ${was.status.toUpperCase()}` : ''}`}</small>
                        </span>
                      )}
                    </span>
                  )
                })}
              </div>
              {team.length === 0 && <p className="battle-bag__empty">No team set — your partner battles alone.</p>}
              <div className="trainer-prep__actions">
                <button type="button" className="adventure__go" onClick={trainerBattle} data-sfx="off" disabled={!ready}>
                  Battle!
                </button>
                {!runRegion && (
                  <button
                    type="button"
                    className="adventure__run"
                    onClick={() => {
                      if (trainer.league || trainer.origin || trainer.trial) setBattleMusic(region)
                      setTrainer(null)
                      setPhase('idle')
                      sfxRun()
                      say('You walked away. Bzzt!')
                    }}
                  >
                    Leave
                  </button>
                )}
              </div>
            </div>
          ) : phase === 'noble' && wild?.calmed && onlyBallFor(wild) ? (
            <div className="noble-catch">
              <span className="battle-bag__title">Only {ITEMS[onlyBallFor(wild)].name === 'Origin Ball' ? 'an' : 'a'} {ITEMS[onlyBallFor(wild)].name} can hold it</span>
              <button type="button" className="bag-item" onClick={() => throwAtNoble(onlyBallFor(wild))} data-sfx="off">
                <img src={itemSprite(onlyBallFor(wild))} alt="" width="30" height="30" />
                <span>
                  {ITEMS[onlyBallFor(wild)].name} <small>{bag.items[onlyBallFor(wild)] ? 'Never fails' : 'Rotom has one for you'}</small>
                </span>
                {bag.items[onlyBallFor(wild)] > 0 && <small>×{bag.items[onlyBallFor(wild)]}</small>}
              </button>
              {wild.noble !== catchKey && (
              <button
                type="button"
                className="adventure__run"
                onClick={() => {
                  if (legendEncounter(wild)) setBattleMusic(region)
                  setWild(null)
                  setPhase('idle')
                  say(`${wild.name} will wait for you. Bzzt!`)
                }}
              >
                Later
              </button>
              )}
            </div>
          ) : phase === 'noble' && wild?.calmed ? (
            <div className="noble-catch">
              <span className="battle-bag__title">Throw any ball — it always works</span>
              {ballsFor(region)
                .filter((id) => bag.items[id])
                .map((id) => (
                <button key={id} type="button" className="bag-item" onClick={() => throwAtNoble(id)} data-sfx="off">
                  <img src={itemSprite(id)} alt="" width="30" height="30" />
                  <span>{ITEMS[id].name}</span>
                  <small>×{bag.items[id]}</small>
                </button>
              ))}
              {!ballsFor(region).some((id) => bag.items[id]) && (
                <button type="button" className="bag-item" onClick={() => throwAtNoble(null)} data-sfx="off">
                  <img src={itemSprite('poke-ball')} alt="" width="30" height="30" />
                  <span>
                    Poké Ball <small>Rotom’s spare — you have no balls!</small>
                  </span>
                </button>
              )}
              {wild.noble !== catchKey && (
              <button
                type="button"
                className="adventure__run"
                onClick={() => {
                  if (legendEncounter(wild)) setBattleMusic(region)
                  setWild(null)
                  setPhase('idle')
                  say(`${wild.name} will wait for you. Bzzt!`)
                }}
              >
                Later
              </button>
              )}
            </div>
          ) : phase === 'found' ? (
            <>
              <button type="button" className="adventure__go" onClick={battle} data-sfx="off">
                {wild?.noble !== undefined && !wild.roaming ? 'Calm it down!' : 'Battle!'}
              </button>
              <button type="button" className="adventure__run" onClick={run}>
                Run
              </button>
            </>
          ) : runRegion ? (
            // in the Pokémon League: no scanning — the next battle is on its way
            <div className="league-next" role="status">
              <span className="league-next__ball" aria-hidden="true" />
              <span>
                <b>Preparing for the next battle…</b>
                <small>
                  {leagueStep(progressOf(league, runRegion).elite).kind === 'champion'
                    ? 'The Champion is waiting. Your team carries on as it is — no healing.'
                    : 'The next of the Elite Four is waiting. Your team carries on as it is — no healing.'}
                </small>
              </span>
            </div>
          ) : (
            <>
            {calmedNoble !== -1 && !busy && ready && (
              <button type="button" className="adventure__go is-noble" onClick={() => meetCalmNoble(calmedNoble)} data-sfx="off">
                {calmedNoble === 'origin'
                  ? '✦ Catch Arceus!'
                  : TRIALS[calmedNoble]
                    ? `✦ Catch ${TRIALS[calmedNoble].name}!`
                    : isRoamKey(calmedNoble)
                      ? `✦ Catch ${makeRoamer(Number(calmedNoble.slice(5)), partner.level, items, dexStats).name}!`
                  : `♛ Catch ${makeNoble(calmedNoble, items, dexStats)?.name ?? NOBLES[calmedNoble].name}!`}
              </button>
            )}
            {catchKey || calmedNoble !== -1 ? (
              // a legendary (or a Hisui Noble) you've beaten is waiting: no scanning — catch it
              <div className="league-next is-catch" role="status">
                <span className="league-next__ball" aria-hidden="true" />
                <span>
                  <b>{calmName(catchKey ?? calmedNoble)} is waiting for you!</b>
                  <small>
                    {catchKey
                      ? 'You can’t leave or scan until it’s caught — throw a ball, it always works.'
                      : 'It’s calm now — catch it with an Origin Ball, it always works.'}
                  </small>
                </span>
              </div>
            ) : lastFrom !== 'scan' && phase !== 'idle' && !resting ? (
              // after a Gym, the League or a legendary (not the DexNav): back to the map, not "Scan again"
              <button type="button" className="adventure__go" onClick={openRegion} disabled={!ready || busy} data-sfx="off">
                🗺 Back to the {regionName} map
              </button>
            ) : (
            <button type="button" className="adventure__go" onClick={scan} disabled={!ready || busy || resting} data-sfx="off">
              {resting
                ? `Resting… ${clock(left)}`
                : phase === 'scanning'
                  ? 'Scanning…'
                  : busy
                    ? '…'
                    : phase === 'idle'
                      ? 'Scan surroundings'
                      : 'Scan again'}
            </button>
            )}
            </>
          )}
        </div>
      )}
      {!ready && <p className="adventure__wait">Loading Pokémon data…</p>}
      {leaving && (
        <LeaveNotice
          locked={Boolean(lockRegion)}
          text={leaveText}
          onStay={() => setLeaving(null)}
          onProceed={() => {
            const target = leaving
            setLeaving(null)
            leaveAnyway(target)
          }}
        />
      )}
    </div>
  )
}

// what a Trainer says, in a speech bubble beside them on the field
function SpeechBubble({ who, text }) {
  return (
    <span className="field__speech" role="status">
      <b>{who}</b>
      {text.replace(/^"|"$/g, '')}
    </span>
  )
}
