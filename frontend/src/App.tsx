import { Route, Routes } from 'react-router-dom'
import Shell from './components/Shell.tsx'
import Analytics from './pages/Analytics.tsx'
import Breakdown from './pages/Breakdown.tsx'
import Dashboard from './pages/Dashboard.tsx'
import DailyPlanner from './pages/DailyPlanner.tsx'
import DocumentAI from './pages/DocumentAI.tsx'
import Focus from './pages/Focus.tsx'
import LanguageBridge from './pages/LanguageBridge.tsx'
import MissionControl from './pages/MissionControl.tsx'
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
        <Route path="language-bridge" element={<LanguageBridge />} />
        <Route path="document-ai" element={<DocumentAI />} />
        <Route path="daily-planner" element={<DailyPlanner />} />
        <Route path="mission-control" element={<MissionControl />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  )
}
