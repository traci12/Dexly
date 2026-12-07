
import AppTabBar from '../../components/AppTabBar.jsx'
import MysteryGift from './MysteryGift.jsx'
import PCTabs from './PCTabs.jsx'
import '../Dex/Dex.css'
import './PartnerPC.css'

/** Gifts (a PC tab): Mystery Gift — gifts via the internet or a code, and the ones you've received. */
export default function GiftsScreen() {

  return (
    <div className="app pc-app">
      <header className="quiz-bar">
        <h1 className="quiz-bar__title">PC</h1>
      </header>
      <main className="quiz-body pc-body">
        <PCTabs active="gifts" />
        <MysteryGift />
      </main>
      <AppTabBar active="pc" />
    </div>
  )
}
