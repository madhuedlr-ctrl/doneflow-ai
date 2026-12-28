import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  LayoutDashboard,
  Languages,
  FileText,
  CalendarCheck,
  LineChart,
  ListTodo,
  Menu,
  Crosshair,
  Settings,
  Sparkles,
  Timer,
  X,
} from 'lucide-react'
import { cn } from '../lib/cn.ts'
import { useAppState } from '../state/AppState.tsx'

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/breakdown', label: 'Breakdown', icon: Sparkles, end: false },
  { to: '/tasks', label: 'My Tasks', icon: ListTodo, end: false },
  { to: '/focus', label: 'Focus', icon: Timer, end: false },
  { to: '/language-bridge', label: 'Language Bridge', icon: Languages, end: false },
  { to: '/document-ai', label: 'Document AI', icon: FileText, end: false },
  { to: '/daily-planner', label: 'Daily Planner', icon: CalendarCheck, end: false },
  { to: '/mission-control', label: 'Mission Control', icon: Crosshair, end: false },
  { to: '/analytics', label: 'Analytics', icon: LineChart, end: false },
  { to: '/settings', label: 'Settings', icon: Settings, end: false },
]

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <img
  src="/doneflow-ai.png"
  alt="DONEFLOW AI"
  className="size-11 rounded-2xl object-contain"
/>
      <div>
        <p className="font-display text-lg leading-none font-semibold tracking-tight">DONEFLOW</p>
        <p className="mt-1 text-[11px] tracking-[0.18em] text-white/45 uppercase">Stop procrastinating</p>
      </div>
    </div>
  )
}

function NavItems({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1">
      {links.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition',
              isActive
                ? 'bg-white/10 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]'
                : 'text-white/58 hover:bg-white/6 hover:text-white',
            )
          }
        >
          <item.icon className="size-4" />
          {item.label}
        </NavLink>
      ))}
    </nav>
  )
}

export default function Shell() {
  const location = useLocation()
  const { productivity, pending } = useAppState()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    setOpen(false)
  }, [location.pathname])

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[280px_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-white/10 bg-[#070B18]/75 px-5 py-6 backdrop-blur-xl lg:flex">
        <Brand />
        <div className="mt-8">
          <NavItems />
        </div>
        <div className="mt-auto rounded-3xl border border-white/10 bg-white/[0.04] p-4">
          <p className="text-xs tracking-[0.16em] text-white/45 uppercase">In motion</p>
          <p className="font-display mt-2 text-3xl font-semibold">{productivity}%</p>
          <p className="mt-1 text-sm text-white/55">
            {pending.length === 0 ? 'Nothing waiting.' : `${pending.length} still open.`}
          </p>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#070B18]/75 px-4 py-3 backdrop-blur-xl lg:hidden">
          <Brand />
          <button
            type="button"
            className="grid size-11 place-items-center rounded-2xl border border-white/10 bg-white/5"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </header>

        <AnimatePresence>
          {open ? (
            <motion.div
              className="fixed inset-0 z-40 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <button
                type="button"
                className="absolute inset-0 bg-[#070B18]/70"
                aria-label="Close menu"
                onClick={() => setOpen(false)}
              />
              <motion.div
                className="absolute top-0 right-0 flex h-full w-[min(100%,320px)] flex-col border-l border-white/10 bg-[#0D1426] p-5"
                initial={{ x: 24 }}
                animate={{ x: 0 }}
                exit={{ x: 24 }}
              >
                <NavItems onNavigate={() => setOpen(false)} />
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  )
}
