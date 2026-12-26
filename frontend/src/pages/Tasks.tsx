import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Loader2, Search, Trash2, Volume2 } from 'lucide-react'
import { speakText } from '../lib/api.ts'
import { cn } from '../lib/cn.ts'
import { formatDay, isOverdue } from '../lib/dates.ts'
import type { Priority, Task } from '../lib/types.ts'
import { useAppState } from '../state/AppState.tsx'
import { EmptyState, Glass, PageHeader, PriorityBadge, ProgressBar, buttonClass, fieldClass } from '../components/ui.tsx'

type StatusFilter = 'all' | 'pending' | 'completed'

export default function Tasks() {
  const { tasks, updateTask, deleteTask, progress, complete } = useAppState()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [priority, setPriority] = useState<Priority | 'all'>('all')
  const [confirmId, setConfirmId] = useState<string | null>(null)

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return tasks.filter((task) => {
      const done = complete(task)
      if (status === 'pending' && done) return false
      if (status === 'completed' && !done) return false
      if (priority !== 'all' && task.priority !== priority) return false
      if (!needle) return true
      const haystack = [task.title, ...task.steps.map((step) => step.title)].join(' ').toLowerCase()
      return haystack.includes(needle)
    })
  }, [tasks, query, status, priority, complete])

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Library"
        title="Everything you meant to start."
        body="Search, filter, and close the loop. Completion follows the steps you actually check off."
      />

      <Glass className="p-4 sm:p-5">
        <div className="grid gap-3 lg:grid-cols-[1fr_auto_auto]">
          <label className="relative block" htmlFor="task-search">
            <span className="sr-only">Search tasks</span>
            <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-white/40" />
            <input
              id="task-search"
              className={cn(fieldClass, 'pl-11')}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search titles and steps"
            />
          </label>
          <div className="flex rounded-2xl border border-white/10 bg-white/[0.03] p-1">
            {(['all', 'pending', 'completed'] as const).map((item) => (
              <button
                key={item}
                type="button"
                className={cn(
                  'rounded-xl px-3 py-2 text-sm capitalize',
                  status === item ? 'bg-white/10 text-white' : 'text-white/55',
                )}
                onClick={() => setStatus(item)}
              >
                {item}
              </button>
            ))}
          </div>
          <select
            className={fieldClass}
            aria-label="Filter by priority"
            value={priority}
            onChange={(event) => setPriority(event.target.value as Priority | 'all')}
          >
            <option value="all">All priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
      </Glass>

      {tasks.length === 0 ? (
        <EmptyState
          title="Your list is clear"
          body="Capture a task from the dashboard, or generate a first breakdown."
          action={
            <Link to="/breakdown" className={buttonClass}>
              Generate steps
            </Link>
          }
        />
      ) : null}

      {tasks.length > 0 && visible.length === 0 ? (
        <EmptyState title="No matches" body="Try another word, or reset the filters to see the full list." />
      ) : null}

      <div className="space-y-3">
        {visible.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            done={complete(task)}
            percent={progress(task)}
            confirming={confirmId === task.id}
            onConfirm={() => setConfirmId(task.id)}
            onCancel={() => setConfirmId(null)}
            onDelete={() => {
              deleteTask(task.id)
              setConfirmId(null)
            }}
            onToggleManual={(checked) =>
              updateTask(task.id, (current) => ({ ...current, manualComplete: checked }))
            }
            onToggleStep={(stepId, checked) =>
              updateTask(task.id, (current) => ({
                ...current,
                steps: current.steps.map((step) => (step.id === stepId ? { ...step, done: checked } : step)),
              }))
            }
          />
        ))}
      </div>
    </div>
  )
}

function TaskCard({
  task,
  done,
  percent,
  confirming,
  onConfirm,
  onCancel,
  onDelete,
  onToggleManual,
  onToggleStep,
}: {
  task: Task
  done: boolean
  percent: number
  confirming: boolean
  onConfirm: () => void
  onCancel: () => void
  onDelete: () => void
  onToggleManual: (checked: boolean) => void
  onToggleStep: (stepId: string, checked: boolean) => void
}) {
  const overdue = isOverdue(task.deadline, done)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [speaking, setSpeaking] = useState(false)
  const [speechError, setSpeechError] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl)
    }
  }, [audioUrl])

  async function handleListen() {
    if (speaking) return

    setSpeaking(true)
    setSpeechError(null)

    const planText = [
      `Task: ${task.title}.`,
      'Here are your action steps.',
      ...task.steps.map((step, index) =>
        `Step ${index + 1}: ${step.title}. Duration: ${step.duration}. Status: ${step.done ? 'completed' : 'pending'}.`,
      ),
      `Overall progress: ${percent} percent complete.`,
    ].join(' ')

    try {
      const audio = await speakText(planText, 'en-IN', 'ritu')
      const nextUrl = URL.createObjectURL(audio)
      setAudioUrl((current) => {
        if (current) URL.revokeObjectURL(current)
        return nextUrl
      })
    } catch (cause) {
      setSpeechError(cause instanceof Error ? cause.message : 'Could not generate speech.')
    } finally {
      setSpeaking(false)
    }
  }

  return (
    <Glass className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className={cn('text-lg font-medium', done && 'text-white/50 line-through')}>{task.title}</h2>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <PriorityBadge priority={task.priority} />
            <span className="text-xs text-white/45">{done ? 'Completed' : 'Pending'}</span>
            {task.deadline ? (
              <span className={cn('text-xs', overdue ? 'text-rose-200' : 'text-white/45')}>
                {overdue ? 'Overdue · ' : 'Due '}
                {formatDay(task.deadline)}
              </span>
            ) : (
              <span className="text-xs text-white/35">No deadline</span>
            )}
          </div>
        </div>
        <div className="text-right">
          <p className="font-display text-2xl font-semibold">{percent}%</p>
          {confirming ? (
            <div className="mt-2 flex gap-2">
              <button type="button" className="text-xs text-rose-200" onClick={onDelete}>
                Confirm delete
              </button>
              <button type="button" className="text-xs text-white/50" onClick={onCancel}>
                Keep
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="mt-2 inline-flex items-center gap-1 text-xs text-white/45 hover:text-white"
              onClick={onConfirm}
            >
              <Trash2 className="size-3.5" />
              Delete
            </button>
          )}
        </div>
      </div>

      <div className="mt-4">
        <ProgressBar value={percent} />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-white/75 transition hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => void handleListen()}
          disabled={speaking}
        >
          {speaking ? <Loader2 className="size-4 animate-spin" /> : <Volume2 className="size-4" />}
          {speaking ? 'Generating audio...' : 'Listen to task & plan'}
        </button>
        <span className="text-xs text-white/35">Powered by Sarvam Bulbul</span>
      </div>

      {speechError && (
        <p className="mt-2 text-xs text-rose-200" role="alert">
          {speechError}
        </p>
      )}

      {audioUrl && (
        <audio
          className="mt-3 w-full"
          controls
          autoPlay
          src={audioUrl}
          onError={() => setSpeechError('Audio could not be played. Please try again.')}
        />
      )}

      {task.steps.length === 0 ? (
        <label className="mt-4 flex items-center gap-2 text-sm text-white/70">
          <input
            type="checkbox"
            className="size-4 accent-[#7C3AED]"
            checked={task.manualComplete}
            onChange={(event) => onToggleManual(event.target.checked)}
          />
          Mark complete
        </label>
      ) : (
        <ul className="mt-4 space-y-2">
          {task.steps.map((step) => (
            <li key={step.id}>
              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  className="mt-1 size-4 accent-[#7C3AED]"
                  checked={step.done}
                  onChange={(event) => onToggleStep(step.id, event.target.checked)}
                />
                <span className={cn(step.done && 'text-white/40 line-through')}>
                  {step.title}
                  <span className="ml-2 text-xs text-white/40">{step.duration}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </Glass>
  )
}
