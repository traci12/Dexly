import { useEffect, useState } from 'react'

import AppTabBar from '../../components/AppTabBar.jsx'
import RotomPick from '../../components/RotomPick.jsx'
import { loadDexList } from '../../lib/pokeapi.js'
import PokeMart from './PokeMart.jsx'
import '../Dex/Dex.css'
import './PartnerPC.css'

/** Poké Mart (its own tab): spend the Poké Dollars you win on items. */
export default function MartScreen() {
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
        <h1 className="quiz-bar__title">Poké Mart</h1>
      </header>
      <main className="quiz-body pc-body">
        <PokeMart />
      </main>
      <AppTabBar active="mart" onAskRotom={() => setAsking(true)} askOpen={asking} askDisabled={!items} />
      {asking && items && <RotomPick pool={items} onClose={() => setAsking(false)} />}
    </div>
  )
}
