import PhoneShell from './components/PhoneShell.jsx'
import FriendAlerts from './components/FriendAlerts.jsx'
import ScreenErrorBoundary from './components/ScreenErrorBoundary.jsx'
import { useEffect } from 'react'

import { replaceRoute, useHashRoute } from './hooks/useHashRoute.js'
import { captureEmailLink, cloudUid } from './lib/cloud.js'
import { syncFriends } from './lib/friends.js'
import { markCaughtLegends, useLegendToCatch } from './lib/legendCatch.js'
import { useNobles } from './lib/nobles.js'
import { leagueRunOf, useLeague } from './lib/league.js'
import usePartnerFinds from './hooks/usePartnerFinds.js'
import DexDetail from './screens/Dex/DexDetail.jsx'
import DexList from './screens/Dex/DexList.jsx'
import WhosThat from './screens/Quiz/WhosThat.jsx'
import MyTeam from './screens/Team/MyTeam.jsx'
import PartnerPC from './screens/PC/PartnerPC.jsx'
import GiftsScreen from './screens/PC/GiftsScreen.jsx'
import TrainingScreen from './screens/PC/TrainingScreen.jsx'
import BagScreen from './screens/PC/BagScreen.jsx'
import AdventureScreen from './screens/PC/AdventureScreen.jsx'
import MartScreen from './screens/PC/MartScreen.jsx'
import Welcome from './screens/Welcome/Welcome.jsx'
import TrainerScreen from './screens/Trainer/TrainerScreen.jsx'
import FriendsScreen from './screens/Trainer/FriendsScreen.jsx'

// opened from Rotom's email (registering for a cloud save): on to the Trainer page to finish
captureEmailLink()

export default function App() {
  const { screen: route, id, form } = useHashRoute()
  usePartnerFinds()
  // in the middle of the Pokémon League: the Adventure is the only screen (even after reopening
  // the app) until you beat the Champion or lose
  // — or a legendary you've beaten is waiting to be caught: until you catch it
  const legend = useLegendToCatch()
  // signed in: friend requests and battle challenges are checked when the app opens (a dot on Trainer)
  useEffect(() => {
    if (cloudUid()) syncFriends().catch(() => {})
  }, [])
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
  else if (screen === 'training') page = <TrainingScreen />
  else if (screen === 'adventure') page = <AdventureScreen />
  else if (screen === 'mart') page = <MartScreen />
  else if (screen === 'trainer') page = <TrainerScreen />
  else if (screen === 'friends') page = <FriendsScreen />
  else page = <Welcome />

  const onWelcome = !['dex', 'quiz', 'team', 'pc', 'gifts', 'training', 'adventure', 'mart', 'trainer', 'friends'].includes(screen)
  // Status bar: over the start screen, light for the Pokédex app's list, red over a Pokémon.
  const tone = onWelcome ? 'clear' : id ? 'red' : 'light'
  return (
    <>
      {/* (a screen that crashes shows Rotom's message, not a blank page) */}
      <ScreenErrorBoundary resetKey={`${screen}/${id ?? ''}`}>{page}</ScreenErrorBoundary>
      {/* Every screen is shown inside a smartphone */}
      <PhoneShell tone={tone} homeTone={onWelcome ? 'light' : 'dark'} />
      {/* friend requests, challenges and results, as they come in */}
      <FriendAlerts />
    </>
  )
}
