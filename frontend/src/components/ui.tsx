import type { ReactNode } from 'react'
import { cn } from '../lib/cn.ts'
import type { Priority } from '../lib/types.ts'

export function PageHeader({
  eyebrow,
  title,
  body,
  action,
}: {
  eyebrow: string
  title: string
  body: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-[0.22em] text-violet-300/90 uppercase">{eyebrow}</p>
        <h1 className="font-display mt-2 text-4xl leading-none font-semibold tracking-tight text-balance sm:text-5xl">
          {title}
        </h1>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-white/62">{body}</p>
      </div>
      {action}
    </div>
  )
}

export function Glass({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section
      className={cn(
        'rounded-[28px] border border-white/10 bg-[#0D1426]/80 shadow-[0_24px_80px_rgba(0,0,0,0.28)] backdrop-blur-xl',
        className,
      )}
    >
      {children}
    </section>
  )
}

const priorityTone: Record<Priority, string> = {
  high: 'bg-rose-400/15 text-rose-200 ring-rose-300/30',
  medium: 'bg-amber-300/15 text-amber-100 ring-amber-200/30',
  low: 'bg-emerald-300/15 text-emerald-100 ring-emerald-200/25',
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span className={cn('rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset', priorityTone[priority])}>
      {priority}
    </span>
  )
}

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string
  body: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-[24px] border border-dashed border-white/15 bg-white/[0.03] px-5 py-8">
      <h2 className="font-display text-2xl font-semibold">{title}</h2>
      <p className="max-w-md text-sm leading-relaxed text-white/60">{body}</p>
      {action}
    </div>
  )
}

export function ProgressBar({ value }: { value: number }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-white/10" aria-hidden="true">
      <div
        className="h-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#2563EB]"
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  )
}

export const fieldClass =
  'w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-[#F8FAFC] outline-none transition placeholder:text-white/35 focus:border-[#7C3AED] focus:ring-2 focus:ring-[#7C3AED]/40'

export const buttonClass =
  'inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#7C3AED] to-[#2563EB] px-4 py-3 text-sm font-semibold text-white shadow-[0_10px_30px_rgba(124,58,237,0.35)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50'

export const ghostButtonClass =
  'inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm font-medium text-white/80 transition hover:bg-white/10'
