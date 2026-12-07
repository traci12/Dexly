import { useEffect, useState } from 'react'

import AppTabBar from '../../components/AppTabBar.jsx'
import RotomPick from '../../components/RotomPick.jsx'
import { loadDexList } from '../../lib/pokeapi.js'
import MysteryGift from './MysteryGift.jsx'
import '../Dex/Dex.css'
import './PartnerPC.css'

/** Gifts (its own tab): Mystery Gift — gifts via the internet or a code, and the ones you've received. */
export default function GiftsScreen() {
  const [asking, setAsking] = useState(false)
  const [items, setItems] = useState(null)

  useEffect(() => {
    let alive = true
    loadDexList()
      .then((data) => alive && setItems(data.items))
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])

  return (
    <div className="app pc-app">
      <header className="quiz-bar">
        <h1 className="quiz-bar__title">Gifts</h1>
      </header>
      <main className="quiz-body pc-body">
        <MysteryGift />
      </main>
      <AppTabBar active="gifts" onAskRotom={() => setAsking(true)} askOpen={asking} askDisabled={!items} />
      {asking && items && <RotomPick pool={items} onClose={() => setAsking(false)} />}
    </div>
  )
}
