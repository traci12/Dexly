import MusicButton from './components/MusicButton.jsx'
import { useHashRoute } from './hooks/useHashRoute.js'
import DexDetail from './screens/Dex/DexDetail.jsx'
import DexList from './screens/Dex/DexList.jsx'
import Welcome from './screens/Welcome/Welcome.jsx'

export default function App() {
  const { screen, id, form } = useHashRoute()

  let page
  if (screen === 'dex' && id) page = <DexDetail key={`${id}/${form ?? ''}`} id={id} initialForm={form} />
  else if (screen === 'dex') page = <DexList />
  else page = <Welcome />

  return (
    <>
      {page}
      <MusicButton />
    </>
  )
}
