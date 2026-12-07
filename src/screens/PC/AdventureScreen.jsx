import { useEffect, useState } from 'react'

import AppTabBar from '../../components/AppTabBar.jsx'
import RotomPick from '../../components/RotomPick.jsx'
import usePartner from '../../hooks/usePartner.js'
import { loadDexList } from '../../lib/pokeapi.js'
import Adventure from './Adventure.jsx'
import TrainerNameDialog from '../../components/TrainerNameDialog.jsx'
import { readPref, writePref } from '../../lib/prefs.js'
import '../Dex/Dex.css'
import './PartnerPC.css'

/** Adventure (its own tab): scan a region with the DexNav, battle and catch wild Pokémon with your partner. */
export default function AdventureScreen() {
  const partner = usePartner()
  const [asking, setAsking] = useState(false)
  const [items, setItems] = useState(null)
  // your Trainer name: asked before your first adventure; tap yourself on the field to change it
  const [trainerName, setTrainerName] = useState(() => readPref('trainerName', ''))
  const [renaming, setRenaming] = useState(false)
  const saveName = (value) => {
    writePref('trainerName', value)
    setTrainerName(value)
    setRenaming(false)
  }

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
        <h1 className="quiz-bar__title">Adventure</h1>
      </header>
      <main className="quiz-body pc-body">
        {partner ? (
          <Adventure partner={partner} items={items} trainerName={trainerName || 'You'} onRename={() => setRenaming(true)} />
        ) : (
          <div className="dex-message">
            <p className="dex-message__title">You need a partner first!</p>
            <p>Choose your partner Pokémon in the PC, then come back to explore.</p>
            <a className="rotom-pick__go" href="#/pc">
              Go to the PC
            </a>
          </div>
        )}
      </main>
      <AppTabBar active="adventure" onAskRotom={() => setAsking(true)} askOpen={asking} askDisabled={!items} />
      {partner && (!trainerName || renaming) && (
        <TrainerNameDialog current={trainerName} onSave={saveName} onClose={trainerName ? () => setRenaming(false) : null} />
      )}
      {asking && items && <RotomPick pool={items} onClose={() => setAsking(false)} />}
    </div>
  )
}
