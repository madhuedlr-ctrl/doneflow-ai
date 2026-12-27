import type { Task } from './types.ts'
import { taskProgress } from './storage.ts'

export type TaskRecommendation = {
  task: Task
  score: number
  urgency: 'Overdue' | 'Critical' | 'High' | 'Normal' | 'Low'
  reason: string
}

export function getTaskRecommendation(task: Task): TaskRecommendation {
  const priorityScores = {
    high: 40,
    medium: 25,
    low: 10,
  }

  let score = priorityScores[task.priority]
  let deadlineReason = 'No deadline set'

  if (task.deadline) {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const deadline = new Date(`${task.deadline}T00:00:00`)
    const daysLeft = Math.ceil(
      (deadline.getTime() - today.getTime()) / 86400000,
    )

    if (daysLeft < 0) {
      score += 60
      deadlineReason = 'This task is overdue'
    } else if (daysLeft === 0) {
      score += 50
      deadlineReason = 'Due today'
    } else if (daysLeft === 1) {
      score += 40
      deadlineReason = 'Due tomorrow'
    } else if (daysLeft <= 3) {
      score += 25
      deadlineReason = `Due in ${daysLeft} days`
    } else if (daysLeft <= 7) {
      score += 10
      deadlineReason = `Due in ${daysLeft} days`
    } else {
      deadlineReason = `Due in ${daysLeft} days`
    }
  }

  const progress = taskProgress(task)
  const remainingSteps = task.steps.filter((step) => !step.done).length

  score += Math.min(remainingSteps * 3, 15)
  score += Math.round((100 - progress) * 0.1)

  let urgency: TaskRecommendation['urgency'] = 'Low'

  if (task.deadline && deadlineReason === 'This task is overdue') {
    urgency = 'Overdue'
  } else if (score >= 85) {
    urgency = 'Critical'
  } else if (score >= 65) {
    urgency = 'High'
  } else if (score >= 40) {
    urgency = 'Normal'
  }

  const priorityReason =
    task.priority === 'high'
      ? 'Marked as high priority'
      : task.priority === 'medium'
        ? 'Marked as medium priority'
        : 'Marked as low priority'

  const reason = `${deadlineReason} · ${priorityReason} · ${remainingSteps} steps remaining`

  return { task, score, urgency, reason }
}

export function getSmartRecommendations(tasks: Task[]) {
  return tasks
    .map(getTaskRecommendation)
    .sort((a, b) => b.score - a.score)
}
