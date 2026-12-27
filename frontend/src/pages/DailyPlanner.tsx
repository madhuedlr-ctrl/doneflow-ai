import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Flame,
  Sparkles,
  Target,
} from 'lucide-react'
import { useAppState } from '../state/AppState.tsx'
import { getSmartRecommendations } from '../lib/priorityEngine.ts'
import { isOverdue } from '../lib/dates.ts'
import {
  Glass,
  PageHeader,
  PriorityBadge,
  ProgressBar,
  buttonClass,
} from '../components/ui.tsx'

function todayKey() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export default function DailyPlanner() {
  const { pending, completed, progress } = useAppState()
  const today = todayKey()
  const storageKey = `doneflow.daily-plan.${today}`

  const [commitments, setCommitments] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey)
      return saved ? JSON.parse(saved) as string[] : []
    } catch {
      return []
    }
  })

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(commitments))
  }, [commitments, storageKey])

  function toggleCommitment(id: string) {
    setCommitments((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    )
  }

  const plan = useMemo(
    () => getSmartRecommendations(pending),
    [pending],
  )

  const overdue = pending.filter(
    (task) => isOverdue(task.deadline, false),
  )

  const dueToday = pending.filter(
    (task) => task.deadline === today,
  )

  const scheduled = plan.slice(0, 5)
  const remaining = Math.max(0, pending.length - scheduled.length)

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="YOUR DAILY EXECUTION PLAN"
        title="Make today count."
        body="A focused plan built from your actual tasks, deadlines and priorities. Start with the work that matters most."
        action={
          <Link to="/tasks" className={buttonClass}>
            View all tasks <ArrowRight className="size-4" />
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Tasks waiting', value: pending.length, icon: Target },
          { label: 'Overdue', value: overdue.length, icon: Flame },
          { label: 'Due today', value: dueToday.length, icon: CalendarDays },
          { label: 'Completed', value: completed.length, icon: CheckCircle2 },
          { label: "Today's commitments", value: commitments.length, icon: CalendarDays },
        ].map((item) => (
          <Glass key={item.label} className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs tracking-wider text-white/45 uppercase">
                {item.label}
              </p>
              <item.icon className="size-4 text-violet-300" />
            </div>
            <p className="font-display mt-3 text-4xl font-semibold">
              {item.value}
            </p>
          </Glass>
        ))}
      </div>

      <Glass className="space-y-4 p-6">
        <div className="flex items-center gap-3">
          <Sparkles className="size-5 text-violet-300" />
          <h2 className="font-display text-xl font-semibold">
            Today's execution progress
          </h2>
        </div>
        <div className="flex items-end justify-between">
          <p className="text-sm text-white/55">
            {completed.length} completed · {pending.length} remaining
          </p>
          <p className="font-display text-2xl font-semibold">
            {progress.length === 0 ? 0 : Math.round(
              completed.length / (completed.length + pending.length) * 100
            )}%
          </p>
        </div>
        <ProgressBar
          value={
            completed.length + pending.length === 0
              ? 0
              : completed.length / (completed.length + pending.length) * 100
          }
        />
        <p className="text-xs text-white/40">
          Overall task completion across your workspace.
        </p>
      </Glass>

      <div className="space-y-4">
        <div>
          <p className="text-xs tracking-[0.18em] text-violet-300 uppercase">
            Recommended order
          </p>
          <h2 className="font-display mt-2 text-2xl font-semibold">
            Your next best actions
          </h2>
          <p className="mt-1 text-sm text-white/50">
            Ranked by deadline urgency, priority and unfinished steps.
          </p>
        </div>

        {scheduled.length === 0 ? (
          <Glass className="p-8 text-center">
            <CheckCircle2 className="mx-auto size-9 text-emerald-300" />
            <h3 className="font-display mt-3 text-xl font-semibold">
              You're all caught up!
            </h3>
            <p className="mt-2 text-sm text-white/50">
              Add a new task whenever you're ready.
            </p>
          </Glass>
        ) : (
          scheduled.map((item, index) => (
            <Glass key={item.task.id} className="p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <div className="grid size-10 shrink-0 place-items-center rounded-2xl bg-violet-400/10 font-semibold text-violet-200">
                  {index + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-medium">{item.task.title}</h3>
                  <p className="mt-2 text-xs text-white/50">
                    {item.reason}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <PriorityBadge priority={item.task.priority} />
                    <span className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-white/60">
                      {item.urgency}
                    </span>
                    {item.task.deadline && (
                      <span className="flex items-center gap-1 text-xs text-white/45">
                        <Clock3 className="size-3" />
                        {item.task.deadline}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-white/65">
                    <input
                      type="checkbox"
                      checked={commitments.includes(item.task.id)}
                      onChange={() => toggleCommitment(item.task.id)}
                      className="size-4 accent-violet-500"
                    />
                    Plan for today
                  </label>
                  <Link
                    to={`/focus?task=${encodeURIComponent(item.task.id)}`}
                    className={buttonClass}
                  >
                    Start focus <ArrowRight className="size-4" />
                  </Link>
                </div>
              </div>
            </Glass>
          ))
        )}

        {remaining > 0 && (
          <p className="text-center text-sm text-white/45">
            {remaining} more tasks waiting in My Tasks.
          </p>
        )}
      </div>
    </div>
  )
}
