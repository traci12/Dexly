import Button from '../../components/Button.jsx'
import Device from '../../components/Device.jsx'
import { navigate } from '../../hooks/useHashRoute.js'
import Hero from './Hero.jsx'
import './Welcome.css'

export default function Welcome() {
  return (
    <Device actions={<Button onClick={() => navigate('/dex')}>Start</Button>}>
      <Hero />
    </Device>
  )
}
