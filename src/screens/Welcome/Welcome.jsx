import Button from '../../components/Button.jsx'
import { navigate } from '../../hooks/useHashRoute.js'
import './Welcome.css'

export default function Welcome() {
  return (
    <main className="app welcome">
      <div className="welcome__hero" aria-hidden="true">
        <span className="welcome__ring welcome__ring--lg" />
        <span className="welcome__ring welcome__ring--sm" />
        <span className="welcome__logo">
          D<span className="welcome__logo-dot" />
        </span>
      </div>

      <div className="welcome__sheet">
        <h1 className="welcome__title">Welcome to Dexly</h1>
        <p className="welcome__text">
          Browse every Pokémon by generation, with types, stats and cries. Everything you open is
          saved on your device.
        </p>
        <Button onClick={() => navigate('/dex')}>Get started</Button>
      </div>
    </main>
  )
}
