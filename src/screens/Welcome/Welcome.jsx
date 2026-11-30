import Button from '../../components/Button.jsx'
import Hero from './Hero.jsx'
import './Welcome.css'

export default function Welcome() {
  // TODO: point these at the sign-up and sign-in screens once they exist.
  const handleStart = () => {}
  const handleLogIn = () => {}

  return (
    <main className="welcome">
      <div className="device">
        <div className="device__top">
          <span className="device__power">
            <span className="device__led" aria-hidden="true" />
            PWR
          </span>
          <span className="device__model">DX-01</span>
        </div>

        <div className="device__bezel">
          <Hero />
        </div>

        <div className="device__hardware" aria-hidden="true">
          <span className="device__grille">
            <span />
            <span />
            <span />
            <span />
            <span />
          </span>
          <span className="device__knob" />
        </div>

        <div className="device__actions">
          <Button onClick={handleStart}>Start</Button>
          <Button variant="secondary" onClick={handleLogIn}>
            Log in
          </Button>
        </div>

        <p className="device__brand" aria-hidden="true">
          DEXLY <span>FIELD UNIT</span>
        </p>
      </div>
    </main>
  )
}
