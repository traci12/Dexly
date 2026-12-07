import rotomPhone from '../assets/icons/rotom-phone.webp'
import usePartner from '../hooks/usePartner.js'
import { canPetToday } from '../lib/partner.js'
import Icon from './Icon.jsx'

/**
 * The Pokédex app's tab bar: Pokédex (list), Quiz (Who's That Pokémon?), PC (your partner, your
 * team and Mystery Gift), Adventure, Poké Mart and Rotom (Ask Rotom).
 * `active`: 'dex' | 'quiz' | 'pc' | 'adventure' | 'mart'.
 */
export default function AppTabBar({ active, onAskRotom, askOpen = false, askDisabled = false }) {
  const partner = usePartner()
  // A dot on PC when there's something to do there: choose a partner, or today's visit.
  const pcDot = !partner || canPetToday(partner)
  return (
    <nav className="tab-bar" aria-label="Dexly">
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
        Quiz
      </a>
      <a
        className={`tab-bar__item${active === 'pc' ? ' is-active' : ''}`}
        href="#/pc"
        aria-current={active === 'pc' ? 'page' : undefined}
      >
        <span className="tab-bar__icon">
          <Icon name="pc" size={22} />
          {pcDot && <span className="tab-bar__dot" aria-label="Something new" />}
        </span>
        PC
      </a>
      <a
        className={`tab-bar__item${active === 'adventure' ? ' is-active' : ''}`}
        href="#/adventure"
        aria-current={active === 'adventure' ? 'page' : undefined}
      >
        <Icon name="radar" size={22} />
        Adventure
      </a>
      <a
        className={`tab-bar__item${active === 'mart' ? ' is-active' : ''}`}
        href="#/mart"
        aria-current={active === 'mart' ? 'page' : undefined}
      >
        <Icon name="shop" size={22} />
        Mart
      </a>
      <button
        type="button"
        className={`tab-bar__item tab-bar__item--rotom${askOpen ? ' is-active' : ''}`}
        onClick={onAskRotom}
        disabled={askDisabled}
      >
        <img src={rotomPhone} alt="" width="24" height="24" draggable="false" />
        Rotom
      </button>
    </nav>
  )
}
