import { useMemo, useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  AudioLines,
  Check,
  Circle,
  Clock3,
  Flag,
  Loader2,
  Mic,
  MicOff,
  Rocket,
  Sparkles,
  Target,
  Volume2,
} from 'lucide-react'
import { requestBreakdown, speakText, dictateAudio } from '../lib/api.ts'
import { parseSteps } from '../lib/parseSteps.ts'
import { cn } from '../lib/cn.ts'
import type { Priority, Step, Task } from '../lib/types.ts'
import { useAppState } from '../state/AppState.tsx'
import {
  Glass,
  PageHeader,
  ProgressBar,
  buttonClass,
  fieldClass,
} from '../components/ui.tsx'

export default function MissionControl() {
  const { tasks, createTask, updateTask, progress } = useAppState()
  const [goal, setGoal] = useState('')
  const [deadline, setDeadline] = useState('')
  const [priority, setPriority] = useState<Priority>('high')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [activeMissionId, setActiveMissionId] = useState<string | null>(null)
  const [recording, setRecording] = useState(false)
  const [voiceLoading, setVoiceLoading] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const missions = useMemo(
    () =>
      tasks
        .filter((task) => task.breakdown.startsWith('[MISSION]'))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [tasks],
  )

  const activeMission =
    missions.find((mission) => mission.id === activeMissionId) ??
    missions.find((mission) => !mission.completedAt) ??
    missions[0] ??
    null

  async function createMission(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!goal.trim()) return

    setLoading(true)
    setError('')

    try {
      const result = await requestBreakdown(
        `Create a practical execution roadmap for this major goal: ${goal.trim()}. ` +
          `Break it into 4 to 7 specific, sequential, achievable actions. ` +
          `Include realistic duration estimates for each action. ` +
          `Make every action concrete and measurable. Return only a numbered list.`,
      )

      const parsed = parseSteps(result.breakdown)
      if (!parsed.length) throw new Error('No actionable steps were generated.')

      const steps: Step[] = parsed.map((step) => ({
        id: crypto.randomUUID(),
        title: step.title,
        duration: step.duration,
        done: false,
      }))

      const mission = createTask({
        title: goal.trim(),
        priority,
        deadline: deadline ? new Date(`${deadline}T23:59:00`).toISOString() : null,
        steps,
        breakdown: `[MISSION]\n${result.breakdown}`,
      })

      setActiveMissionId(mission.id)
      setGoal('')
      setDeadline('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create your mission. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  function toggleStep(mission: Task, stepId: string) {
    updateTask(mission.id, (current) => ({
      ...current,
      steps: current.steps.map((step) =>
        step.id === stepId ? { ...step, done: !step.done } : step,
      ),
    }))
  }

  async function startRecording() {
    try {
      setError('')
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream

      const recorder = new MediaRecorder(stream)
      recorderRef.current = recorder
      const chunks: BlobPart[] = []

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data)
      }

      recorder.onstop = async () => {
        setVoiceLoading(true)
        try {
          const blob = new Blob(chunks, {
            type: recorder.mimeType || 'audio/webm',
          })
          const result = await dictateAudio(blob, 'mission.webm', 'unknown')
          setGoal((current) => (current ? `${current} ${result.text}` : result.text))
        } catch {
          setError('Voice transcription failed. Please try again.')
        } finally {
          setVoiceLoading(false)
          stream.getTracks().forEach((track) => track.stop())
          streamRef.current = null
        }
      }

      recorder.start()
      setRecording(true)
    } catch {
      setError('Microphone access is unavailable. Please check browser permissions.')
    }
  }

  function stopRecording() {
    if (recorderRef.current?.state === 'recording') {
      recorderRef.current.stop()
    }
    setRecording(false)
  }

  async function listenToMission(mission: Task) {
    setSpeaking(true)
    setError('')
    try {
      const unfinished = mission.steps.filter((step) => !step.done)
      const text = unfinished.length
        ? `Your mission is ${mission.title}. You have completed ${mission.steps.length - unfinished.length} out of ${mission.steps.length} steps. Your next actions are: ${unfinished.map((step, index) => `${index + 1}. ${step.title}`).join('. ')}`
        : `Congratulations! Your mission ${mission.title} is complete.`

      const audio = await speakText(text, 'en-IN', 'ritu')
      const url = URL.createObjectURL(audio)
      const player = new Audio(url)
      player.onended = () => {
        URL.revokeObjectURL(url)
        setSpeaking(false)
      }
      player.onerror = () => {
        URL.revokeObjectURL(url)
        setSpeaking(false)
      }
      await player.play()
    } catch {
      setError('Could not play the mission briefing. Please try again.')
      setSpeaking(false)
    }
  }

  const completedSteps = activeMission?.steps.filter((step) => step.done).length ?? 0
  const totalSteps = activeMission?.steps.length ?? 0
  const missionProgress = activeMission ? progress(activeMission) : 0

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="DAY 04 · EXECUTION INTELLIGENCE"
        title="Mission Control"
        body="Turn your biggest goals into clear missions. Plan with AI, execute one step at a time, and keep moving."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Glass className="p-5">
          <div className="flex items-center gap-2 text-sm text-white/55">
            <Target className="size-4" /> Total missions
          </div>
          <p className="mt-3 font-display text-3xl font-semibold">{missions.length}</p>
        </Glass>
        <Glass className="p-5">
          <div className="flex items-center gap-2 text-sm text-white/55">
            <Rocket className="size-4" /> In progress
          </div>
          <p className="mt-3 font-display text-3xl font-semibold">
            {missions.filter((mission) => !mission.completedAt).length}
          </p>
        </Glass>
        <Glass className="p-5">
          <div className="flex items-center gap-2 text-sm text-white/55">
            <Flag className="size-4" /> Completed
          </div>
          <p className="mt-3 font-display text-3xl font-semibold">
            {missions.filter((mission) => mission.completedAt).length}
          </p>
        </Glass>
      </div>

      <Glass className="relative overflow-hidden p-5 sm:p-7">
        <div className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-blue-500/10 blur-3xl" />
        <div className="relative">
          <div className="mb-5 flex items-center gap-3">
            <div className="grid size-11 place-items-center rounded-2xl border border-blue-400/20 bg-blue-400/10">
              <Sparkles className="size-5 text-blue-300" />
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold">Launch a new mission</h2>
              <p className="text-sm text-white/50">Powered by Sarvam 105B</p>
            </div>
          </div>

          <form onSubmit={createMission} className="space-y-4">
            <div>
              <label className="mb-2 block text-sm text-white/70">What do you want to accomplish?</label>
              <textarea
                value={goal}
                onChange={(event) => setGoal(event.target.value)}
                placeholder="Example: Prepare for my upcoming AI/ML internship interviews..."
                className={cn(fieldClass, 'min-h-28 resize-y')}
                required
                maxLength={500}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm text-white/70">Target deadline</label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(event) => setDeadline(event.target.value)}
                  min={new Date().toISOString().slice(0, 10)}
                  className={fieldClass}
                />
              </div>
              <div>
                <label className="mb-2 block text-sm text-white/70">Mission priority</label>
                <select
                  value={priority}
                  onChange={(event) => setPriority(event.target.value as Priority)}
                  className={fieldClass}
                >
                  <option value="high">High priority</option>
                  <option value="medium">Medium priority</option>
                  <option value="low">Low priority</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={recording ? stopRecording : startRecording}
                disabled={voiceLoading}
                className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/75 transition hover:bg-white/10 disabled:opacity-50"
              >
                {recording ? <MicOff className="size-4" /> : <Mic className="size-4" />}
                {recording ? 'Stop recording' : voiceLoading ? 'Transcribing...' : 'Speak your mission'}
              </button>
              <button type="submit" disabled={loading || !goal.trim()} className={buttonClass}>
                {loading ? <Loader2 className="size-4 animate-spin" /> : <Rocket className="size-4" />}
                {loading ? 'Building roadmap...' : 'Generate mission'}
              </button>
            </div>
          </form>

          {error && (
            <p role="alert" className="mt-4 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200">
              {error}
            </p>
          )}
        </div>
      </Glass>

      {missions.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs tracking-[0.16em] text-blue-300 uppercase">Your execution space</p>
              <h2 className="mt-1 font-display text-2xl font-semibold">Mission roadmap</h2>
            </div>
            <span className="text-sm text-white/45">{missions.length} saved missions</span>
          </div>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.4fr)]">
            <div className="space-y-3">
              {missions.map((mission) => {
                const value = progress(mission)
                const selected = activeMission?.id === mission.id
                return (
                  <button
                    key={mission.id}
                    type="button"
                    onClick={() => setActiveMissionId(mission.id)}
                    className={cn(
                      'w-full rounded-3xl border p-4 text-left transition',
                      selected
                        ? 'border-blue-400/35 bg-blue-400/[0.08]'
                        : 'border-white/10 bg-white/[0.025] hover:bg-white/[0.06]',
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-medium leading-snug">{mission.title}</p>
                      {mission.completedAt ? (
                        <Check className="size-4 shrink-0 text-emerald-300" />
                      ) : (
                        <Circle className="size-4 shrink-0 text-white/35" />
                      )}
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-white/45">
                      <span>{mission.priority} priority</span>
                      <span>{value}% complete</span>
                    </div>
                    <div className="mt-2"><ProgressBar value={value} /></div>
                  </button>
                )
              })}
            </div>

            {activeMission && (
              <Glass className="space-y-5 p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs tracking-[0.14em] text-blue-300 uppercase">Active mission</p>
                    <h3 className="mt-2 font-display text-xl font-semibold">{activeMission.title}</h3>
                    <div className="mt-2 flex flex-wrap gap-3 text-xs text-white/45">
                      <span className="inline-flex items-center gap-1">
                        <Flag className="size-3" /> {activeMission.priority} priority
                      </span>
                      {activeMission.deadline && (
                        <span className="inline-flex items-center gap-1">
                          <Clock3 className="size-3" />
                          Due {new Date(activeMission.deadline).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => listenToMission(activeMission)}
                    disabled={speaking}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white/75 hover:bg-white/10 disabled:opacity-50"
                  >
                    {speaking ? <AudioLines className="size-4 animate-pulse" /> : <Volume2 className="size-4" />}
                    {speaking ? 'Playing...' : 'Listen'}
                  </button>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between text-sm">
                    <span className="text-white/55">Mission progress</span>
                    <strong>{missionProgress}%</strong>
                  </div>
                  <ProgressBar value={missionProgress} />
                  <p className="mt-2 text-xs text-white/45">
                    {completedSteps} of {totalSteps} actions completed
                  </p>
                </div>

                <div className="space-y-3">
                  {activeMission.steps.map((step, index) => (
                    <motion.button
                      key={step.id}
                      type="button"
                      whileTap={{ scale: 0.99 }}
                      onClick={() => toggleStep(activeMission, step.id)}
                      className={cn(
                        'flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition',
                        step.done
                          ? 'border-emerald-400/15 bg-emerald-400/[0.045]'
                          : 'border-white/10 bg-white/[0.025] hover:bg-white/[0.06]',
                      )}
                    >
                      <span
                        className={cn(
                          'mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border',
                          step.done
                            ? 'border-emerald-300 bg-emerald-300 text-[#07110D]'
                            : 'border-white/20 text-white/40',
                        )}
                      >
                        {step.done ? <Check className="size-3.5" /> : <span className="text-xs">{index + 1}</span>}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn('block text-sm font-medium', step.done && 'text-white/45 line-through')}>
                          {step.title}
                        </span>
                        <span className="mt-1 block text-xs text-white/40">
                          {step.duration === 'Unspecified' ? 'Duration not estimated' : step.duration}
                        </span>
                      </span>
                    </motion.button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-3 border-t border-white/10 pt-4">
                  <Link to={`/tasks`} className="text-sm text-blue-300 hover:text-blue-200">
                    View in My Tasks →
                  </Link>
                  <Link to={`/focus?task=${activeMission.id}`} className="text-sm text-white/60 hover:text-white">
                    Start focus session →
                  </Link>
                </div>
              </Glass>
            )}
          </div>
        </section>
      )}

      {missions.length === 0 && (
        <Glass className="flex flex-col items-center px-6 py-12 text-center">
          <div className="grid size-14 place-items-center rounded-2xl border border-blue-400/20 bg-blue-400/10">
            <Target className="size-6 text-blue-300" />
          </div>
          <h2 className="mt-4 font-display text-xl font-semibold">Your next big goal starts here.</h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-white/50">
            Create your first mission. DONEFLOW AI will turn it into a roadmap you can actually execute.
          </p>
        </Glass>
      )}
    </div>
  )
}
