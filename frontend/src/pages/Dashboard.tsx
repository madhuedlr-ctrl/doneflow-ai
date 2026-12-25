import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Plus } from 'lucide-react'
import { greeting, minutesToday } from '../lib/dates.ts'
import { cn } from '../lib/cn.ts'
import type { Priority } from '../lib/types.ts'
import { useAppState } from '../state/AppState.tsx'
import { EmptyState, Glass, PageHeader, PriorityBadge, ProgressBar, buttonClass, fieldClass } from '../components/ui.tsx'

export default function Dashboard() {
  const { data, pending, completed, productivity, tasks, createTask, progress, complete } = useAppState()
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState<Priority>(data.preferences.defaultPriority)
  const [deadline, setDeadline] = useState('')
  const focusToday = minutesToday(data.sessions)
  const recent = tasks.slice(0, 4)

  function onCreate(event: FormEvent) {
    event.preventDefault()
    const next = title.trim()
    if (!next) return
    createTask({
      title: next,
      priority,
      deadline: deadline || null,
      steps: [],
      breakdown: '',
    })
    setTitle('')
    setDeadline('')
  }

  const stats = [
    { label: 'Pending', value: String(pending.length), note: 'Waiting on you' },
    { label: 'Completed', value: String(completed.length), note: 'Closed in this browser' },
    { label: 'Productivity', value: `${productivity}%`, note: 'Completed ÷ all tasks' },
    { label: 'Focus today', value: `${focusToday}m`, note: 'Finished pomodoros' },
  ]

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Track 05"
        title={greeting(data.profile.name)}
        body={data.profile.intention}
        action={
          <Link to="/breakdown" className={buttonClass}>
            Break a task down
            <ArrowUpRight className="size-4" />
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Glass key={stat.label} className="p-5">
            <p className="text-xs tracking-[0.16em] text-white/45 uppercase">{stat.label}</p>
            <p className="font-display mt-3 text-4xl font-semibold tracking-tight">{stat.value}</p>
            <p className="mt-2 text-sm text-white/50">{stat.note}</p>
          </Glass>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_0.8fr]">
        <Glass className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold">Recent tasks</h2>
            <Link to="/tasks" className="text-sm text-white/60 hover:text-white">
              View all
            </Link>
          </div>
          <div className="mt-5 space-y-3">
            {recent.length === 0 ? (
              <EmptyState
                title="No tasks yet"
                body="Add something small here, or let Sarvam 105B turn a stuck task into steps."
                action={
                  <Link to="/breakdown" className={buttonClass}>
                    Open breakdown
                  </Link>
                }
              />
            ) : (
              recent.map((task) => (
                <article key={task.id} className="rounded-2xl border border-white/8 bg-white/[0.03] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-medium">{task.title}</h3>
                    <PriorityBadge priority={task.priority} />
                  </div>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="flex-1">
                      <ProgressBar value={progress(task)} />
                    </div>
                    <span className="text-xs text-white/50">{progress(task)}%</span>
                  </div>
                  <p className="mt-2 text-xs text-white/40">
                    {complete(task) ? 'Completed' : 'Pending'}
                    {task.steps.length > 0 ? ` · ${task.steps.length} steps` : ''}
                  </p>
                </article>
              ))
            )}
          </div>
        </Glass>

        <Glass className="p-5 sm:p-6">
          <h2 className="font-display text-2xl font-semibold">Quick capture</h2>
          <p className="mt-2 text-sm leading-relaxed text-white/55">
            Park the task now. Break it into steps when you are ready to start.
          </p>
          <form className="mt-5 space-y-3" onSubmit={onCreate}>
            <label className="block text-sm text-white/70" htmlFor="quick-title">
              Task
              <input
                id="quick-title"
                className={cn(fieldClass, 'mt-2')}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Send the lab report"
                maxLength={200}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm text-white/70" htmlFor="quick-priority">
                Priority
                <select
                  id="quick-priority"
                  className={cn(fieldClass, 'mt-2')}
                  value={priority}
                  onChange={(event) => setPriority(event.target.value as Priority)}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>
              <label className="text-sm text-white/70" htmlFor="quick-deadline">
                Deadline
                <input
                  id="quick-deadline"
                  type="date"
                  className={cn(fieldClass, 'mt-2')}
                  value={deadline}
                  onChange={(event) => setDeadline(event.target.value)}
                />
              </label>
            </div>
            <button type="submit" className={cn(buttonClass, 'w-full')} disabled={!title.trim()}>
              <Plus className="size-4" />
              Add task
            </button>
          </form>
        </Glass>
      </div>
    </div>
  )
}
