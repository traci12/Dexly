import { useHashRoute } from './hooks/useHashRoute.js'
import DexDetail from './screens/Dex/DexDetail.jsx'
import DexList from './screens/Dex/DexList.jsx'
import Welcome from './screens/Welcome/Welcome.jsx'

export default function App() {
  const { screen, id, form } = useHashRoute()

  if (screen === 'dex' && id) return <DexDetail key={`${id}/${form ?? ''}`} id={id} initialForm={form} />
  if (screen === 'dex') return <DexList />
  return <Welcome />
}
