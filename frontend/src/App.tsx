import { Route, Routes } from 'react-router-dom'
import Shell from './components/Shell.tsx'
import Analytics from './pages/Analytics.tsx'
import Breakdown from './pages/Breakdown.tsx'
import Dashboard from './pages/Dashboard.tsx'
import Focus from './pages/Focus.tsx'
import Settings from './pages/Settings.tsx'
import Tasks from './pages/Tasks.tsx'

export default function App() {
  return (
    <Routes>
      <Route element={<Shell />}>
        <Route index element={<Dashboard />} />
        <Route path="breakdown" element={<Breakdown />} />
        <Route path="tasks" element={<Tasks />} />
        <Route path="focus" element={<Focus />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  )
}
