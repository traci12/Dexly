import rotomPhone from '../assets/icons/rotom-phone.webp'
import Icon from './Icon.jsx'

/**
 * The Pokédex app's tab bar: Home (start screen), Pokédex (list), Who's That? (mini-game),
 * My Team and Ask Rotom (a recommendation). `active`: 'dex' | 'quiz' | 'team'.
 */
export default function AppTabBar({ active, onAskRotom, askOpen = false, askDisabled = false }) {
  return (
    <nav className="tab-bar" aria-label="Dexly">
      <a className="tab-bar__item" href="#/">
        <Icon name="home" size={22} />
        Home
      </a>
      <a
        className={`tab-bar__item${active === 'dex' ? ' is-active' : ''}`}
        href="#/dex"
        aria-current={active === 'dex' ? 'page' : undefined}
        onClick={(event) => {
          if (active !== 'dex') return
          // Already here: tap again to jump back to the top, like most apps.
          event.preventDefault()
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
      >
        <Icon name="grid" size={22} />
        Pokédex
      </a>
      <a
        className={`tab-bar__item${active === 'quiz' ? ' is-active' : ''}`}
        href="#/quiz"
        aria-current={active === 'quiz' ? 'page' : undefined}
      >
        <Icon name="quiz" size={22} />
        Who’s That?
      </a>
      <a
        className={`tab-bar__item${active === 'team' ? ' is-active' : ''}`}
        href="#/team"
        aria-current={active === 'team' ? 'page' : undefined}
      >
        <Icon name="team" size={22} />
        My Team
      </a>
      <button
        type="button"
        className={`tab-bar__item tab-bar__item--rotom${askOpen ? ' is-active' : ''}`}
        onClick={onAskRotom}
        disabled={askDisabled}
      >
        <img src={rotomPhone} alt="" width="24" height="24" draggable="false" />
        Ask Rotom
      </button>
    </nav>
  )
}
