import type { FocusSession, Task } from './types.ts'

export function dayKey(date: Date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

export function dayKeyFromIso(iso: string) {
  return dayKey(new Date(iso))
}

export function greeting(name: string) {
  const hour = new Date().getHours()
  const part = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const trimmed = name.trim()
  return trimmed ? `${part}, ${trimmed}` : part
}

export function formatWhen(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function formatDay(isoDate: string) {
  const [year, month, day] = isoDate.split('-').map(Number)
  if (!year || !month || !day) return isoDate
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}

export function isOverdue(deadline: string | null, complete: boolean) {
  if (!deadline || complete) return false
  const end = new Date(`${deadline}T23:59:59`)
  return end.getTime() < Date.now()
}

export type DayPoint = {
  label: string
  completed: number
  focus: number
}

export function weeklySeries(tasks: Task[], sessions: FocusSession[]): DayPoint[] {
  const points: DayPoint[] = []
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date()
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() - offset)
    const key = dayKey(date)
    points.push({
      label: date.toLocaleDateString(undefined, { weekday: 'short' }),
      completed: tasks.filter((task) => task.completedAt && dayKeyFromIso(task.completedAt) === key)
        .length,
      focus: sessions
        .filter((session) => dayKeyFromIso(session.completedAt) === key)
        .reduce((sum, session) => sum + session.minutes, 0),
    })
  }
  return points
}

export function completionStreak(tasks: Task[]) {
  const days = new Set(
    tasks.flatMap((task) => (task.completedAt ? [dayKeyFromIso(task.completedAt)] : [])),
  )
  const cursor = new Date()
  cursor.setHours(0, 0, 0, 0)
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1)
  let streak = 0
  while (days.has(dayKey(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

export function minutesToday(sessions: FocusSession[]) {
  const today = dayKey(new Date())
  return sessions
    .filter((session) => dayKeyFromIso(session.completedAt) === today)
    .reduce((sum, session) => sum + session.minutes, 0)
}
