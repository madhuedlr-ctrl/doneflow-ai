import { useState } from 'react'
import { BrainCircuit, Loader2, Sparkles, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { requestPrismPrioritization } from '../lib/api.ts'
import type { Task } from '../lib/types.ts'
import { Glass, buttonClass } from './ui.tsx'

export default function PrismDecision({ tasks }: { tasks: Task[] }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [recommendation, setRecommendation] = useState<{
    id: string
    confidence: number
    probabilities: Record<string, number>
  } | null>(null)

  async function analyseTasks() {
    if (tasks.length < 2 || loading) return

    setLoading(true)
    setError(null)
    setRecommendation(null)

    try {
      const result = await requestPrismPrioritization(
        tasks.map((task) => ({
          id: task.id,
          title: task.title,
          priority: task.priority,
          deadline: task.deadline,
          remaining_steps: task.steps.filter((step) => !step.done).length,
        })),
      )

      const selectedTask = tasks.find(
        (task) => task.id === result.recommended_task_id,
      )

      if (!selectedTask) {
        throw new Error('Prism returned an unknown task.')
      }

      setRecommendation({
        id: result.recommended_task_id,
        confidence: result.confidence,
        probabilities: result.probabilities,
      })
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not analyse your tasks.',
      )
    } finally {
      setLoading(false)
    }
  }

  const selectedTask = tasks.find(
    (task) => task.id === recommendation?.id,
  )

  if (tasks.length === 0) return null

  return (
    <Glass className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-cyan-200">
            <BrainCircuit className="size-5" />
            <span className="text-xs font-semibold tracking-[0.18em] uppercase">
              Sarvam Prism
            </span>
          </div>
          <h2 className="font-display mt-3 text-2xl font-semibold">
            AI Decision Centre
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/55">
            Let AI evaluate your pending tasks and identify what deserves your
            attention first.
          </p>
        </div>

        <button
          type="button"
          className={buttonClass}
          onClick={() => void analyseTasks()}
          disabled={tasks.length < 2 || loading}
        >
          {loading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Sparkles className="size-4" />
          )}
          {loading ? 'Analysing...' : 'Analyse my tasks'}
        </button>
      </div>

      {tasks.length < 2 && (
        <p className="mt-4 text-xs text-white/40">
          Add at least one more pending task to compare priorities with Prism.
        </p>
      )}

      {error && (
        <p className="mt-4 text-sm text-rose-200" role="alert">
          {error}
        </p>
      )}

      {selectedTask && recommendation && (
        <div className="mt-5 rounded-2xl border border-cyan-300/15 bg-cyan-300/[0.05] p-4">
          <p className="text-xs font-semibold tracking-widest text-cyan-200 uppercase">
            Prism recommends starting with
          </p>

          <h3 className="mt-2 text-lg font-semibold">
            {selectedTask.title}
          </h3>

          <p className="mt-2 text-sm text-white/55">
            Confidence: {(recommendation.confidence * 100).toFixed(1)}%
          </p>

          <div className="mt-4 space-y-3">
            {tasks.map((task) => {
              const probability =
                (recommendation.probabilities[task.id] ?? 0) * 100

              return (
                <div key={task.id}>
                  <div className="mb-1 flex justify-between gap-3 text-xs">
                    <span className="text-white/65">{task.title}</span>
                    <span className="tabular-nums text-white/50">
                      {probability.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                    <div
                      className="h-full rounded-full bg-cyan-300"
                      style={{ width: `${Math.min(100, probability)}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>

          <Link
            to={`/focus?task=${encodeURIComponent(selectedTask.id)}`}
            className={buttonClass + ' mt-5'}
          >
            Start recommended task
            <ArrowRight className="size-4" />
          </Link>
        </div>
      )}
    </Glass>
  )
}
