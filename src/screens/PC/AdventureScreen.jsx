import { useEffect, useState } from 'react'

import AppTabBar from '../../components/AppTabBar.jsx'
import usePartner from '../../hooks/usePartner.js'
import { loadDexList } from '../../lib/pokeapi.js'
import Adventure from './Adventure.jsx'
import TrainerNameDialog from '../../components/TrainerNameDialog.jsx'
import { hasGender, saveTrainerProfile, useTrainerProfile } from '../../lib/trainerProfile.js'
import '../Dex/Dex.css'
import './PartnerPC.css'

/** Adventure (its own tab): scan a region with the DexNav, battle and catch wild Pokémon with your partner. */
export default function AdventureScreen() {
  const partner = usePartner()
  const [items, setItems] = useState(null)
  // your Trainer name: asked before your first adventure; tap yourself on the field to change it
  const me = useTrainerProfile()
  // (your name and gender are asked here once — and your gender again if it isn't male or female;
  // neither can be changed from the Adventure: the Trainer card changes your gender)
  const saveProfile = (profile) => saveTrainerProfile(profile)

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
          <Adventure partner={partner} items={items} trainerName={me.name || 'You'} gender={hasGender(me.gender) ? me.gender : 'male'} />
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
      <AppTabBar active="adventure" />
      {partner && (!me.name || !hasGender(me.gender)) && (
        <TrainerNameDialog current={me.name} gender={me.gender} onSave={saveProfile} lockName={Boolean(me.name)} />
      )}
    </div>
  )
}
