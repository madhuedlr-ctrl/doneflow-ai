import { defaultData, type AppData, type Task } from './types.ts'

const KEY = 'doneflow.state.v1'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function loadState(): AppData {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return defaultData
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed)) return defaultData
    return {
      profile: {
        ...defaultData.profile,
        ...(isRecord(parsed.profile) ? parsed.profile : {}),
      },
      preferences: {
        ...defaultData.preferences,
        ...(isRecord(parsed.preferences) ? parsed.preferences : {}),
      },
      tasks: Array.isArray(parsed.tasks) ? (parsed.tasks as Task[]) : [],
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    } as AppData
  } catch {
    return defaultData
  }
}

export function saveState(data: AppData) {
  localStorage.setItem(KEY, JSON.stringify(data))
}

export function isTaskComplete(task: Task) {
  if (task.steps.length === 0) return task.manualComplete
  return task.steps.every((step) => step.done)
}

export function syncCompletion(task: Task): Task {
  const complete = isTaskComplete(task)
  if (complete && !task.completedAt) {
    return { ...task, completedAt: new Date().toISOString() }
  }
  if (!complete && task.completedAt) {
    return { ...task, completedAt: null }
  }
  return task
}

export function taskProgress(task: Task) {
  if (task.steps.length === 0) return task.manualComplete ? 100 : 0
  const done = task.steps.filter((step) => step.done).length
  return Math.round((done / task.steps.length) * 100)
}
