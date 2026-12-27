import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Pause, Play, RotateCcw } from 'lucide-react'
import { cn } from '../lib/cn.ts'
import { useAppState } from '../state/AppState.tsx'
import { Glass, PageHeader, buttonClass, fieldClass, ghostButtonClass } from '../components/ui.tsx'

function formatClock(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export default function Focus() {
  const { data, pending, addSession } = useAppState()
  const [searchParams] = useSearchParams()
  const lengthMinutes = data.preferences.pomodoroMinutes
  const [taskId, setTaskId] = useState(() => searchParams.get('task') ?? '')
  const [secondsLeft, setSecondsLeft] = useState(lengthMinutes * 60)
  const [running, setRunning] = useState(false)
  const [finishedNote, setFinishedNote] = useState('')
  const endAt = useRef<number | null>(null)
  const shouldRecord = useRef(false)
  const recorded = useRef(false)
  const pristine = useRef(true)

  useEffect(() => {
    if (running || !pristine.current) return
    setSecondsLeft(lengthMinutes * 60)
  }, [lengthMinutes, running])

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => {
      if (!endAt.current) return
      const left = Math.max(0, Math.round((endAt.current - Date.now()) / 1000))
      setSecondsLeft(left)
      if (left === 0) {
        setRunning(false)
        if (shouldRecord.current && !recorded.current) {
          recorded.current = true
          shouldRecord.current = false
          const task = pending.find((item) => item.id === taskId) ?? null
          addSession({
            taskId: task?.id ?? null,
            taskTitle: task?.title ?? 'Open focus',
            completedAt: new Date().toISOString(),
            minutes: lengthMinutes,
          })
          setFinishedNote(`Saved a ${lengthMinutes}-minute session.`)
        }
      }
    }, 250)
    return () => window.clearInterval(id)
  }, [running, addSession, lengthMinutes, pending, taskId])

  const total = Math.max(lengthMinutes * 60, 1)
  const radius = 92
  const circumference = 2 * Math.PI * radius
  const elapsed = 1 - secondsLeft / total
  const selected = pending.find((task) => task.id === taskId) ?? null

  function start() {
    if (secondsLeft === 0) {
      setSecondsLeft(lengthMinutes * 60)
      endAt.current = Date.now() + lengthMinutes * 60 * 1000
    } else {
      endAt.current = Date.now() + secondsLeft * 1000
    }
    recorded.current = false
    shouldRecord.current = true
    pristine.current = false
    setFinishedNote('')
    setRunning(true)
  }

  function pause() {
    setRunning(false)
    endAt.current = null
  }

  function reset() {
    setRunning(false)
    endAt.current = null
    shouldRecord.current = false
    recorded.current = false
    pristine.current = true
    setSecondsLeft(lengthMinutes * 60)
    setFinishedNote('')
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Focus mode"
        title={`${lengthMinutes} quiet minutes.`}
        body="One pomodoro, one task. A session is stored only when the timer reaches zero."
      />

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <Glass className="flex flex-col items-center px-6 py-10">
          <div className="relative grid size-72 place-items-center">
            <svg className="absolute inset-0 -rotate-90" viewBox="0 0 220 220" aria-hidden="true">
              <circle cx="110" cy="110" r={radius} fill="none" stroke="rgba(248,250,252,0.08)" strokeWidth="10" />
              <circle
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke="url(#focus)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - elapsed)}
              />
              <defs>
                <linearGradient id="focus" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#7C3AED" />
                  <stop offset="100%" stopColor="#2563EB" />
                </linearGradient>
              </defs>
            </svg>
            <div className="text-center">
              <p className="font-display text-6xl font-semibold tracking-tight tabular-nums">{formatClock(secondsLeft)}</p>
              <p className="mt-2 text-sm text-white/50">{running ? 'In session' : 'Ready'}</p>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {running ? (
              <button type="button" className={buttonClass} onClick={pause}>
                <Pause className="size-4" />
                Pause
              </button>
            ) : (
              <button type="button" className={buttonClass} onClick={start}>
                <Play className="size-4" />
                Start
              </button>
            )}
            <button type="button" className={ghostButtonClass} onClick={reset}>
              <RotateCcw className="size-4" />
              Reset
            </button>
          </div>
          {finishedNote ? <p className="mt-4 text-sm text-emerald-200">{finishedNote}</p> : null}
        </Glass>

        <Glass className="p-5 sm:p-6">
          <h2 className="font-display text-2xl font-semibold">Current task</h2>
          <label className="mt-4 block text-sm text-white/70" htmlFor="focus-task">
            Work on
            <select
              id="focus-task"
              className={cn(fieldClass, 'mt-2')}
              value={taskId}
              onChange={(event) => setTaskId(event.target.value)}
              disabled={running}
            >
              <option value="">Open focus</option>
              {pending.map((task) => (
                <option key={task.id} value={task.id}>
                  {task.title}
                </option>
              ))}
            </select>
          </label>
          <div className="mt-6 rounded-3xl border border-white/10 bg-white/[0.03] p-5">
            {selected ? (
              <>
                <p className="text-xs tracking-[0.16em] text-white/40 uppercase">{selected.priority} priority</p>
                <p className="font-display mt-2 text-3xl font-semibold tracking-tight">{selected.title}</p>
                <p className="mt-3 text-sm text-white/55">
                  {selected.steps.length === 0
                    ? 'No steps yet. The timer still counts.'
                    : `${selected.steps.filter((step) => !step.done).length} steps remaining.`}
                </p>
              </>
            ) : pending.length === 0 ? (
              <>
                <p className="font-display text-2xl font-semibold">Nothing is waiting.</p>
                <p className="mt-2 text-sm text-white/55">Add a task, then come back and give it twenty-five minutes.</p>
                <Link to="/breakdown" className={cn(buttonClass, 'mt-4')}>
                  Create a breakdown
                </Link>
              </>
            ) : (
              <>
                <p className="font-display text-2xl font-semibold">Open focus</p>
                <p className="mt-2 text-sm text-white/55">
                  The session is stored without a task title. Pick one above if this block belongs to a specific item.
                </p>
              </>
            )}
          </div>
        </Glass>
      </div>
    </div>
  )
}
