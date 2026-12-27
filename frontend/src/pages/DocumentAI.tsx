import { useRef, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  LoaderCircle,
  Plus,
  Sparkles,
  UploadCloud,
} from 'lucide-react'
import {
  getDocumentExtractionStatus,
  uploadDocument,
  type ExtractedDocumentTask,
} from '../lib/api.ts'
import {
  Glass,
  PageHeader,
  PriorityBadge,
  buttonClass,
} from '../components/ui.tsx'
import { useAppState } from '../state/AppState.tsx'

const wait = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms))

export default function DocumentAI() {
  const inputRef = useRef<HTMLInputElement>(null)
  const { createTask } = useAppState()

  const [file, setFile] = useState<File | null>(null)
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [documentTitle, setDocumentTitle] = useState('')
  const [tasks, setTasks] = useState<ExtractedDocumentTask[]>([])
  const [selected, setSelected] = useState<number[]>([])
  const [added, setAdded] = useState(false)

  async function processDocument() {
    if (!file || loading) return

    setLoading(true)
    setError('')
    setTasks([])
    setSelected([])
    setDocumentTitle('')
    setAdded(false)

    try {
      setStatus('Uploading your document...')
      const job = await uploadDocument(file)

      let completed = false

      for (let attempt = 0; attempt < 60; attempt += 1) {
        setStatus(
          attempt === 0
            ? 'Document uploaded. AI extraction started...'
            : 'Reading your document and extracting tasks...',
        )

        await wait(2000)

        const result = await getDocumentExtractionStatus(job.job_id)

        if (result.status === 'completed' || result.status === 'partially_completed') {
          const extracted = result.result?.result

          setDocumentTitle(extracted?.document_title || file.name)
          const foundTasks = extracted?.tasks ?? []

          setTasks(foundTasks)
          setSelected(foundTasks.map((_, index) => index))
          completed = true
          setStatus(
            result.status === 'partially_completed'
              ? 'Extraction completed with some partial results.'
              : 'Document successfully analysed.',
          )
          break
        }

        if (result.status === 'failed' || result.status === 'rejected') {
          throw new Error(result.error || 'Document extraction failed.')
        }
      }

      if (!completed) {
        throw new Error('Extraction is taking longer than expected. Please try again.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
      setStatus('')
    } finally {
      setLoading(false)
    }
  }

  function toggleTask(index: number) {
    setSelected((current) =>
      current.includes(index)
        ? current.filter((item) => item !== index)
        : [...current, index],
    )
    setAdded(false)
  }

  function addSelectedTasks() {
    selected.forEach((index) => {
      const task = tasks[index]
      if (!task) return

      createTask({
        title: task.title,
        priority: task.priority,
        deadline: task.deadline?.trim() || null,
        steps: [
          {
            id: crypto.randomUUID(),
            title: task.title,
            duration: 'Not estimated',
            done: false,
          },
        ],
        breakdown: task.details
          ? `${task.details}\n\nImported using Sarvam Document AI.`
          : 'Imported from a document using Sarvam Document AI.',
      })
    })

    setAdded(true)
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="SARVAM DOCUMENT AI"
        title="Documents into action."
        body="Turn project briefs, assignment sheets and workplans into organised tasks. Upload a PDF and let AI find the work hidden inside."
      />

      <Glass className="p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-2xl bg-violet-400/10 text-violet-300">
            <UploadCloud className="size-5" />
          </div>
          <div>
            <h2 className="font-display text-xl font-semibold">Upload your document</h2>
            <p className="mt-1 text-sm text-white/50">PDF files · Maximum 10 MB</p>
          </div>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null)
            setError('')
            setTasks([])
            setStatus('')
            setAdded(false)
          }}
        />

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-6 flex min-h-36 w-full flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-white/20 bg-white/[0.025] px-4 text-center transition hover:border-violet-400/50 hover:bg-violet-400/[0.04]"
        >
          <FileText className="size-8 text-violet-300" />
          <span className="text-sm font-medium">
            {file ? file.name : 'Choose a PDF to analyse'}
          </span>
          <span className="text-xs text-white/40">
            {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : 'Select a document from your device'}
          </span>
        </button>

        <button
          type="button"
          onClick={processDocument}
          disabled={!file || loading}
          className={`${buttonClass} mt-5 w-full sm:w-auto`}
        >
          {loading ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : (
            <Sparkles className="size-4" />
          )}
          {loading ? 'Analysing document...' : 'Extract tasks with AI'}
        </button>

        {status && (
          <p className="mt-4 flex items-center gap-2 text-sm text-violet-200">
            {loading ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <CheckCircle2 className="size-4 text-emerald-300" />
            )}
            {status}
          </p>
        )}

        {error && (
          <p className="mt-4 flex items-start gap-2 text-sm text-rose-300">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            {error}
          </p>
        )}
      </Glass>

      {tasks.length > 0 && (
        <Glass className="space-y-5 p-6 sm:p-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs tracking-[0.18em] text-violet-300 uppercase">
                Extraction results
              </p>
              <h2 className="font-display mt-2 text-2xl font-semibold">
                {documentTitle}
              </h2>
              <p className="mt-1 text-sm text-white/50">
                {tasks.length} tasks found · {selected.length} selected
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setSelected(
                  selected.length === tasks.length
                    ? []
                    : tasks.map((_, index) => index),
                )
              }
              className="text-left text-sm text-violet-300 hover:text-white"
            >
              {selected.length === tasks.length ? 'Deselect all' : 'Select all'}
            </button>
          </div>

          <div className="space-y-3">
            {tasks.map((task, index) => (
              <label
                key={`${index}-${task.title}`}
                className="flex cursor-pointer gap-3 rounded-2xl border border-white/10 bg-white/[0.025] p-4 transition hover:bg-white/[0.05]"
              >
                <input
                  type="checkbox"
                  checked={selected.includes(index)}
                  onChange={() => toggleTask(index)}
                  className="mt-1 size-4 accent-violet-500"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm leading-relaxed font-medium text-white">
                    {task.title}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <PriorityBadge priority={task.priority} />
                    <span className="text-xs text-white/50">
                      {task.deadline
                        ? `Due ${task.deadline}`
                        : 'No deadline specified'}
                    </span>
                  </div>
                  {task.details && (
                    <p className="mt-2 text-xs leading-relaxed text-white/50">
                      {task.details}
                    </p>
                  )}
                </div>
              </label>
            ))}
          </div>

          <button
            type="button"
            onClick={addSelectedTasks}
            disabled={selected.length === 0 || added}
            className={buttonClass}
          >
            {added ? (
              <CheckCircle2 className="size-4" />
            ) : (
              <Plus className="size-4" />
            )}
            {added ? 'Tasks added successfully' : `Add ${selected.length} selected tasks`}
          </button>

          {added && (
            <p className="text-sm text-emerald-300">
              Your imported tasks are now available in My Tasks and Dashboard.
            </p>
          )}
        </Glass>
      )}
    </div>
  )
}
