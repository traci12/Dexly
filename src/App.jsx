import PhoneShell from './components/PhoneShell.jsx'
import { lazy, Suspense, useEffect } from 'react'

import { replaceRoute, useHashRoute } from './hooks/useHashRoute.js'
import { captureEmailLink } from './lib/cloud.js'
import { markCaughtLegends, useLegendToCatch } from './lib/legendCatch.js'
import { useNobles } from './lib/nobles.js'
import { leagueRunOf, useLeague } from './lib/league.js'
import usePartnerFinds from './hooks/usePartnerFinds.js'
import DexList from './screens/Dex/DexList.jsx'
import Welcome from './screens/Welcome/Welcome.jsx'

// (each screen but the Pokédex list and the start screen loads when you first open it)
const DexDetail = lazy(() => import('./screens/Dex/DexDetail.jsx'))
const WhosThat = lazy(() => import('./screens/Quiz/WhosThat.jsx'))
const MyTeam = lazy(() => import('./screens/Team/MyTeam.jsx'))
const PartnerPC = lazy(() => import('./screens/PC/PartnerPC.jsx'))
const GiftsScreen = lazy(() => import('./screens/PC/GiftsScreen.jsx'))
const BagScreen = lazy(() => import('./screens/PC/BagScreen.jsx'))
const AdventureScreen = lazy(() => import('./screens/PC/AdventureScreen.jsx'))
const MartScreen = lazy(() => import('./screens/PC/MartScreen.jsx'))
const TrainerScreen = lazy(() => import('./screens/Trainer/TrainerScreen.jsx'))

// opened from Rotom's email (registering for a cloud save): on to the Trainer page to finish
captureEmailLink()

export default function App() {
  const { screen: route, id, form } = useHashRoute()
  usePartnerFinds()
  // in the middle of the Pokémon League: the Adventure is the only screen (even after reopening
  // the app) until you beat the Champion or lose
  // — or a legendary you've beaten is waiting to be caught: until you catch it
  const legend = useLegendToCatch()
  // legendaries caught before marks existed get theirs (Mewtwo's Team Rocket Mark…)
  const nobles = useNobles()
  useEffect(() => {
    markCaughtLegends(nobles)
  }, [nobles])
  const inLeague = Boolean(leagueRunOf(useLeague())) || Boolean(legend)
  const screen = inLeague ? 'adventure' : route
  useEffect(() => {
    if (inLeague && route !== 'adventure') replaceRoute('/adventure')
  }, [inLeague, route])

  let page
  if (screen === 'dex' && id) page = <DexDetail key={`${id}/${form ?? ''}`} id={id} initialForm={form} />
  else if (screen === 'dex') page = <DexList />
  else if (screen === 'quiz') page = <WhosThat />
  else if (screen === 'team') page = <MyTeam />
  else if (screen === 'pc') page = <PartnerPC />
  else if (screen === 'gifts') page = <GiftsScreen />
  else if (screen === 'bag') page = <BagScreen />
  else if (screen === 'adventure') page = <AdventureScreen />
  else if (screen === 'mart') page = <MartScreen />
  else if (screen === 'trainer') page = <TrainerScreen />
  else page = <Welcome />

  const onWelcome = !['dex', 'quiz', 'team', 'pc', 'gifts', 'adventure', 'mart', 'trainer'].includes(screen)
  // Status bar: over the start screen, light for the Pokédex app's list, red over a Pokémon.
  const tone = onWelcome ? 'clear' : id ? 'red' : 'light'
  return (
    <>
      {/* (each screen's code loads when you first open it) */}
      <Suspense fallback={<div className="screen-loading" aria-busy="true" />}>{page}</Suspense>
      {/* Every screen is shown inside a smartphone */}
      <PhoneShell tone={tone} homeTone={onWelcome ? 'light' : 'dark'} />
    </>
  )
}
