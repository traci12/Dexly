
import AppTabBar from '../../components/AppTabBar.jsx'
import PokeMart from './PokeMart.jsx'
import '../Dex/Dex.css'
import './PartnerPC.css'

/** Poké Mart (its own tab): spend the Poké Dollars you win on items. */
export default function MartScreen() {

  return (
    <div className="app pc-app">
      <header className="quiz-bar">
        <h1 className="quiz-bar__title">Poké Mart</h1>
      </header>
      <main className="quiz-body pc-body">
        <PokeMart />
      </main>
      <AppTabBar active="mart" />
    </div>
  )
}
