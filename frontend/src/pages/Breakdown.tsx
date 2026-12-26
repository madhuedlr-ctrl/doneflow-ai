
import { useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Loader2, Mic, MicOff, Plus, Sparkles, Trash2 } from 'lucide-react'
import { requestBreakdown, transcribeAudio, speakText } from '../lib/api.ts'
import { cn } from '../lib/cn.ts'
import { parseSteps } from '../lib/parseSteps.ts'
import type { Priority } from '../lib/types.ts'
import { useAppState } from '../state/AppState.tsx'
import {
  Glass,
  PageHeader,
  ProgressBar,
  buttonClass,
  fieldClass,
  ghostButtonClass,
} from '../components/ui.tsx'

export default function Breakdown() {
  const { data, tasks, createTask, updateTask, progress } = useAppState()
  const [params] = useSearchParams()

  const [title, setTitle] = useState(params.get('task') ?? '')
  const [priority, setPriority] = useState<Priority>(data.preferences.defaultPriority)
  const [deadline, setDeadline] = useState('')
  const [activeId, setActiveId] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showRaw, setShowRaw] = useState(false)

  const [recording, setRecording] = useState(false)
  const [transcribing, setTranscribing] = useState(false)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [speaking, setSpeaking] = useState(false)

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const audioChunksRef = useRef<Blob[]>([])

  const task = useMemo(
    () => tasks.find((item) => item.id === activeId) ?? null,
    [tasks, activeId],
  )

  function stopMicrophone() {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    mediaRecorderRef.current = null
    setRecording(false)
  }

  async function startRecording() {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setError('Voice recording is not supported in this browser.')
      return
    }

    try {
      setError(null)

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      })

      streamRef.current = stream

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : ''

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream)

      mediaRecorderRef.current = recorder
      audioChunksRef.current = []

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      recorder.onerror = () => {
        stopMicrophone()
        setError('Recording failed. Please try again.')
      }

      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        })

        stopMicrophone()

        if (!audioBlob.size) {
          setError('No audio recorded. Please try again.')
          return
        }

        try {
          setTranscribing(true)
          setError(null)

          const extension = audioBlob.type.includes('mp4') ? 'm4a' : 'webm'
          const transcript = await transcribeAudio(
            audioBlob,
            `recording.${extension}`,
            'unknown',
          )

          setTitle((current) =>
            current.trim() ? `${current.trim()} ${transcript}` : transcript,
          )
        } catch (cause) {
          setError(
            cause instanceof Error
              ? cause.message
              : 'Could not transcribe your recording.',
          )
        } finally {
          setTranscribing(false)
        }
      }

      recorder.start()
      setRecording(true)
    } catch {
      stopMicrophone()
      setError('Microphone access denied. Please allow microphone permission and try again.')
    }
  }

  function stopRecording() {
    const recorder = mediaRecorderRef.current

    if (recorder && recorder.state !== 'inactive') {
      recorder.stop()
    }
  }

  async function handleSpeak() {
    if (!task || speaking) return

    try {
      setSpeaking(true)
      setError(null)

      const planText = [
        task.title,
        ...task.steps.map(
          (step, index) => `Step ${index + 1}: ${step.title}. Duration: ${step.duration}.`,
        ),
      ].join(' ')

      const audioBlob = await speakText(planText, 'en-IN', 'ritu')
      const nextAudioUrl = URL.createObjectURL(audioBlob)

      setAudioUrl((currentUrl) => {
        if (currentUrl) URL.revokeObjectURL(currentUrl)
        return nextAudioUrl
      })
      setSpeaking(false)
    } catch (cause) {
      setSpeaking(false)
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not generate speech. Please try again.',
      )
    }
  }

  async function generate(event?: FormEvent) {
    event?.preventDefault()

    const next = title.trim()
    if (!next || loading || recording || transcribing) return

    setLoading(true)
    setError(null)

    try {
      const result = await requestBreakdown(next)

      const steps = parseSteps(result.breakdown).map((step) => ({
        id: crypto.randomUUID(),
        title: step.title,
        duration: step.duration,
        done: false,
      }))

      const created = createTask({
        title: result.task,
        priority,
        deadline: deadline || null,
        steps,
        breakdown: result.breakdown,
      })

      setActiveId(created.id)
      setShowRaw(false)
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not generate a breakdown.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Sarvam 105B · Saaras"
        title="Turn the stall into steps."
        body="Describe your task by typing or speaking. DONEFLOW AI turns it into practical action steps."
      />

      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <Glass className="p-5 sm:p-6">
          <form className="space-y-4" onSubmit={generate}>
            <label
              className="block text-sm text-white/70"
              htmlFor="task-title"
            >
              What are you postponing?

              <textarea
                id="task-title"
                className={cn(fieldClass, 'mt-2 min-h-32 resize-y')}
                value={title}
                maxLength={2000}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Prepare the demo narrative for the hackathon jury"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={recording ? stopRecording : () => void startRecording()}
                disabled={transcribing || loading}
                className={cn(
                  ghostButtonClass,
                  recording && 'border-rose-400/40 text-rose-300',
                )}
              >
                {recording ? (
                  <MicOff className="size-4" />
                ) : transcribing ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Mic className="size-4" />
                )}

                {recording
                  ? 'Stop recording'
                  : transcribing
                    ? 'Transcribing...'
                    : 'Speak your task'}
              </button>

              <span className="text-xs text-white/40">
                Powered by Sarvam Saaras
              </span>
            </div>

            {recording && (
              <p className="text-xs text-rose-300" aria-live="polite">
                ● Recording... Click Stop recording when finished.
              </p>
            )}

            {transcribing && (
              <p className="text-xs text-white/50" aria-live="polite">
                Converting your speech into text...
              </p>
            )}

            <div className="grid grid-cols-2 gap-3">
              <label
                className="text-sm text-white/70"
                htmlFor="task-priority"
              >
                Priority
                <select
                  id="task-priority"
                  className={cn(fieldClass, 'mt-2')}
                  value={priority}
                  onChange={(event) =>
                    setPriority(event.target.value as Priority)
                  }
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </label>

              <label
                className="text-sm text-white/70"
                htmlFor="task-deadline"
              >
                Deadline
                <input
                  id="task-deadline"
                  type="date"
                  className={cn(fieldClass, 'mt-2')}
                  value={deadline}
                  onChange={(event) => setDeadline(event.target.value)}
                />
              </label>
            </div>

            <button
              type="submit"
              className={cn(buttonClass, 'w-full')}
              disabled={
                loading ||
                recording ||
                transcribing ||
                !title.trim()
              }
            >
              {loading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Sparkles className="size-4" />
              )}

              {loading ? 'Asking Sarvam 105B' : 'Generate steps'}
            </button>
          </form>

          {error && (
            <div
              className="mt-4 rounded-2xl border border-rose-300/30 bg-rose-400/10 p-4"
              role="alert"
            >
              <p className="text-sm text-rose-100">{error}</p>
              <button
                type="button"
                className={cn(ghostButtonClass, 'mt-3')}
                onClick={() => void generate()}
              >
                Try again
              </button>
            </div>
          )}
        </Glass>

        <Glass className="p-5 sm:p-6">
          {loading && (
            <div className="space-y-3" aria-live="polite">
              <p className="text-sm text-white/60">
                Ordering the work into a short list…
              </p>

              {[0, 1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="h-16 animate-pulse rounded-2xl bg-white/6"
                />
              ))}
            </div>
          )}

          {!loading && !task && (
            <div className="flex min-h-72 flex-col justify-end">
              <p className="font-display text-3xl font-semibold tracking-tight">
                The list appears here.
              </p>

              <p className="mt-3 max-w-md text-sm leading-relaxed text-white/55">
                You will get four to seven actions, each with a duration.
                Check them off, rewrite them, or drop the ones that do not help.
              </p>
            </div>
          )}

          {!loading && task && (
            <div>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs tracking-[0.16em] text-white/40 uppercase">
                    Saved task
                  </p>

                  <h2 className="font-display mt-1 text-2xl font-semibold">
                    {task.title}
                  </h2>
                </div>

                <p className="text-sm text-white/55">
                  {progress(task)}% done
                </p>
              </div>

              <div className="mt-4">
                <ProgressBar value={progress(task)} />
              </div>

              <ul className="mt-5 space-y-3">
                {task.steps.map((step, index) => (
                  <li
                    key={step.id}
                    className="rounded-2xl border border-white/8 bg-white/[0.03] p-3"
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        className="mt-3 size-4 accent-[#7C3AED]"
                        checked={step.done}
                        aria-label={`Mark step ${index + 1} complete`}
                        onChange={(event) =>
                          updateTask(task.id, (current) => ({
                            ...current,
                            steps: current.steps.map((item) =>
                              item.id === step.id
                                ? { ...item, done: event.target.checked }
                                : item,
                            ),
                          }))
                        }
                      />

                      <div className="min-w-0 flex-1 space-y-2">
                        <label
                          className="sr-only"
                          htmlFor={`step-${step.id}`}
                        >
                          Step {index + 1}
                        </label>

                        <input
                          id={`step-${step.id}`}
                          className={cn(
                            fieldClass,
                            step.done && 'text-white/45 line-through',
                          )}
                          value={step.title}
                          onChange={(event) =>
                            updateTask(task.id, (current) => ({
                              ...current,
                              steps: current.steps.map((item) =>
                                item.id === step.id
                                  ? { ...item, title: event.target.value }
                                  : item,
                              ),
                            }))
                          }
                        />

                        <input
                          className={cn(
                            fieldClass,
                            'max-w-48 py-2 text-xs',
                          )}
                          value={step.duration}
                          aria-label={`Duration for step ${index + 1}`}
                          onChange={(event) =>
                            updateTask(task.id, (current) => ({
                              ...current,
                              steps: current.steps.map((item) =>
                                item.id === step.id
                                  ? { ...item, duration: event.target.value }
                                  : item,
                              ),
                            }))
                          }
                        />
                      </div>

                      <button
                        type="button"
                        className="grid size-10 place-items-center rounded-xl text-white/50 hover:bg-white/10 hover:text-white"
                        aria-label={`Delete step ${index + 1}`}
                        onClick={() =>
                          updateTask(task.id, (current) => ({
                            ...current,
                            steps: current.steps.filter(
                              (item) => item.id !== step.id,
                            ),
                          }))
                        }
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  className={ghostButtonClass}
                  onClick={() => void handleSpeak()}
                  disabled={speaking}
                >
                  {speaking ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Sparkles className="size-4" />
                  )}
                  {speaking ? 'Generating voice...' : 'Listen to plan'}
                </button>

                <button
                  type="button"
                  className={ghostButtonClass}
                  onClick={() =>
                    updateTask(task.id, (current) => ({
                      ...current,
                      steps: [
                        ...current.steps,
                        {
                          id: crypto.randomUUID(),
                          title: 'New step',
                          duration: '10 min',
                          done: false,
                        },
                      ],
                    }))
                  }
                >
                  <Plus className="size-4" />
                  Add step
                </button>

                <Link to="/tasks" className={ghostButtonClass}>
                  Open My Tasks
                </Link>

                <button
                  type="button"
                  className={ghostButtonClass}
                  onClick={() => setShowRaw((value) => !value)}
                >
                  {showRaw ? 'Hide model text' : 'Show model text'}
                </button>
              </div>

              {audioUrl && (
                <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                  <p className="mb-2 text-xs text-white/50">Powered by Sarvam Bulbul</p>
                  <audio
                    className="w-full"
                    controls
                    autoPlay
                    src={audioUrl}
                    onPlay={() => setSpeaking(true)}
                    onPause={() => setSpeaking(false)}
                    onEnded={() => setSpeaking(false)}
                  />
                </div>
              )}

              {showRaw && (
                <pre className="mt-4 overflow-x-auto rounded-2xl bg-black/30 p-4 text-sm leading-relaxed whitespace-pre-wrap text-white/75">
                  {task.breakdown || 'No model text stored for this task.'}
                </pre>
              )}
            </div>
          )}
        </Glass>
      </div>
    </div>
  )
}
