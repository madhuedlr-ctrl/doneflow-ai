import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { completionStreak, formatWhen, minutesToday, weeklySeries } from '../lib/dates.ts'
import { useAppState } from '../state/AppState.tsx'
import { EmptyState, Glass, PageHeader } from '../components/ui.tsx'

type TipPayload = {
  name?: string
  value?: number
}

function ChartTip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: TipPayload[]
  label?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-2xl border border-white/10 bg-[#0D1426] px-3 py-2 text-sm shadow-xl">
      <p className="text-white/55">{label}</p>
      {payload.map((item) => (
        <p key={item.name}>
          {item.name}: {item.value}
        </p>
      ))}
    </div>
  )
}

export default function Analytics() {
  const { data, tasks, completed, productivity } = useAppState()
  const series = weeklySeries(tasks, data.sessions)
  const focusMinutes = data.sessions.reduce((sum, session) => sum + session.minutes, 0)
  const steps = tasks.reduce((sum, task) => sum + task.steps.length, 0)
  const stepsDone = tasks.reduce((sum, task) => sum + task.steps.filter((step) => step.done).length, 0)
  const streak = completionStreak(tasks)
  const hasHistory = tasks.length > 0 || data.sessions.length > 0

  const stats = [
    { label: 'Completion', value: `${productivity}%`, note: `${completed.length} of ${tasks.length} tasks` },
    { label: 'Steps checked', value: String(stepsDone), note: steps === 0 ? 'No steps stored' : `of ${steps} steps` },
    { label: 'Focus sessions', value: String(data.sessions.length), note: `${focusMinutes} minutes total` },
    { label: 'Streak', value: `${streak}d`, note: `${minutesToday(data.sessions)} min focused today` },
  ]

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Analytics"
        title="Only what this browser has finished."
        body="Charts read the tasks and focus sessions stored on this device. Empty days stay at zero."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Glass key={stat.label} className="p-5">
            <p className="text-xs tracking-[0.16em] text-white/45 uppercase">{stat.label}</p>
            <p className="font-display mt-3 text-4xl font-semibold">{stat.value}</p>
            <p className="mt-2 text-sm text-white/50">{stat.note}</p>
          </Glass>
        ))}
      </div>

      {!hasHistory ? (
        <EmptyState
          title="No history yet"
          body="Finish a task or let a pomodoro reach zero. The week chart will use those records, not sample data."
        />
      ) : null}

      <Glass className="p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold">This week</h2>
            <p className="mt-1 text-sm text-white/50">Violet is tasks completed. Blue is focus minutes.</p>
          </div>
        </div>
        <div className="mt-6 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={series} barGap={6}>
              <CartesianGrid stroke="rgba(248,250,252,0.06)" vertical={false} />
              <XAxis dataKey="label" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} width={32} />
              <Tooltip content={<ChartTip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
              <Bar dataKey="completed" name="Completed" fill="#7C3AED" radius={[8, 8, 0, 0]} />
              <Bar dataKey="focus" name="Focus min" fill="#2563EB" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Glass>

      <Glass className="p-5 sm:p-6">
        <h2 className="font-display text-2xl font-semibold">Focus log</h2>
        {data.sessions.length === 0 ? (
          <p className="mt-4 text-sm text-white/55">No finished sessions yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-white/8">
            {data.sessions.slice(0, 8).map((session) => (
              <li key={session.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span>{session.taskTitle}</span>
                <span className="text-white/45">
                  {session.minutes}m · {formatWhen(session.completedAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Glass>
    </div>
  )
}
