import { ArrowRight, BrainCircuit, Clock3, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { getSmartRecommendations } from '../lib/priorityEngine.ts'
import type { Task } from '../lib/types.ts'
import { Glass, buttonClass } from './ui.tsx'

export default function SmartRecommendation({ tasks }: { tasks: Task[] }) {
  const recommendation = getSmartRecommendations(tasks)[0]

  if (!recommendation) {
    return (
      <Glass className="p-6">
        <div className="flex items-center gap-3">
          <BrainCircuit className="size-6 text-violet-300" />
          <h2 className="font-display text-xl font-semibold">Smart Priority Engine</h2>
        </div>
        <p className="mt-3 text-sm text-white/55">
          Your next recommended task will appear here when you have pending work.
        </p>
      </Glass>
    )
  }

  const { task, score, urgency, reason } = recommendation

  const urgencyStyle =
    urgency === 'Overdue' || urgency === 'Critical'
      ? 'border-rose-400/30 bg-rose-400/10 text-rose-200'
      : urgency === 'High'
        ? 'border-amber-300/30 bg-amber-300/10 text-amber-100'
        : 'border-violet-300/30 bg-violet-300/10 text-violet-200'

  return (
    <Glass className="relative overflow-hidden p-5 sm:p-6">
      <div className="pointer-events-none absolute -right-16 -top-20 size-48 rounded-full bg-violet-500/10 blur-3xl" />

      <div className="relative">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BrainCircuit className="size-5 text-violet-300" />
            <span className="text-xs font-semibold tracking-[0.16em] text-white/55 uppercase">
              Smart Priority Engine
            </span>
          </div>
          <span className="flex items-center gap-1.5 rounded-full border border-violet-300/20 bg-violet-300/10 px-3 py-1 text-xs text-violet-200">
            <Sparkles className="size-3.5" />
            Recommended next
          </span>
        </div>

        <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${urgencyStyle}`}>
              {urgency}
            </span>
            <h2 className="font-display mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
              {task.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/55">
              {reason}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-center">
            <p className="font-display text-3xl font-semibold tabular-nums">{score}</p>
            <p className="mt-1 text-[10px] tracking-wider text-white/40 uppercase">Priority score</p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
          <p className="flex items-center gap-2 text-xs text-white/45">
            <Clock3 className="size-4" />
            {task.steps.filter((step) => !step.done).length} steps remaining
          </p>
          <Link
            to={`/focus?task=${encodeURIComponent(task.id)}`}
            className={buttonClass}
          >
            Start this task
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </Glass>
  )
}
