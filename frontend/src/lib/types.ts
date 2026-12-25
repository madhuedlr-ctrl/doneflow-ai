export type Priority = 'low' | 'medium' | 'high'

export type Step = {
  id: string
  title: string
  duration: string
  done: boolean
}

export type Task = {
  id: string
  title: string
  priority: Priority
  deadline: string | null
  createdAt: string
  completedAt: string | null
  manualComplete: boolean
  steps: Step[]
  breakdown: string
}

export type FocusSession = {
  id: string
  taskId: string | null
  taskTitle: string
  completedAt: string
  minutes: number
}

export type Profile = {
  name: string
  intention: string
}

export type Preferences = {
  defaultPriority: Priority
  pomodoroMinutes: number
}

export type AppData = {
  profile: Profile
  preferences: Preferences
  tasks: Task[]
  sessions: FocusSession[]
}

export const defaultData: AppData = {
  profile: {
    name: '',
    intention: 'Finish one meaningful step before the day gets noisy.',
  },
  preferences: {
    defaultPriority: 'medium',
    pomodoroMinutes: 25,
  },
  tasks: [],
  sessions: [],
}
