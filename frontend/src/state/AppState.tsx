import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { isTaskComplete, loadState, saveState, syncCompletion, taskProgress } from '../lib/storage.ts'
import type { AppData, FocusSession, Preferences, Profile, Task } from '../lib/types.ts'

type NewTask = {
  title: string
  priority: Task['priority']
  deadline: string | null
  steps: Task['steps']
  breakdown: string
}

type AppStateValue = {
  data: AppData
  tasks: Task[]
  pending: Task[]
  completed: Task[]
  productivity: number
  createTask: (input: NewTask) => Task
  updateTask: (id: string, updater: (task: Task) => Task) => void
  deleteTask: (id: string) => void
  addSession: (session: Omit<FocusSession, 'id'>) => void
  updateProfile: (patch: Partial<Profile>) => void
  updatePreferences: (patch: Partial<Preferences>) => void
  progress: (task: Task) => number
  complete: (task: Task) => boolean
}

const AppStateContext = createContext<AppStateValue | null>(null)

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => loadState())

  useEffect(() => {
    saveState(data)
  }, [data])

  const value = useMemo<AppStateValue>(() => {
    const tasks = [...data.tasks].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    const completed = tasks.filter((task) => isTaskComplete(task))
    const pending = tasks.filter((task) => !isTaskComplete(task))
    const productivity = tasks.length === 0 ? 0 : Math.round((completed.length / tasks.length) * 100)

    return {
      data,
      tasks,
      pending,
      completed,
      productivity,
      progress: taskProgress,
      complete: isTaskComplete,
      createTask: (input) => {
        const task = syncCompletion({
          id: crypto.randomUUID(),
          createdAt: new Date().toISOString(),
          completedAt: null,
          manualComplete: false,
          ...input,
        })
        setData((current) => ({ ...current, tasks: [task, ...current.tasks] }))
        return task
      },
      updateTask: (id, updater) => {
        setData((current) => ({
          ...current,
          tasks: current.tasks.map((task) => (task.id === id ? syncCompletion(updater(task)) : task)),
        }))
      },
      deleteTask: (id) => {
        setData((current) => ({
          ...current,
          tasks: current.tasks.filter((task) => task.id !== id),
        }))
      },
      addSession: (session) => {
        const next: FocusSession = { id: crypto.randomUUID(), ...session }
        setData((current) => ({ ...current, sessions: [next, ...current.sessions] }))
      },
      updateProfile: (patch) => {
        setData((current) => ({ ...current, profile: { ...current.profile, ...patch } }))
      },
      updatePreferences: (patch) => {
        setData((current) => ({
          ...current,
          preferences: { ...current.preferences, ...patch },
        }))
      },
    }
  }, [data])

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
}

export function useAppState() {
  const value = useContext(AppStateContext)
  if (!value) throw new Error('useAppState must be used within AppStateProvider')
  return value
}
