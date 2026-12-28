export type BreakdownResponse = {
  task: string
  breakdown: string
}

function apiBase() {
  return (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')
}

function messageFromDetail(detail: unknown) {
  if (typeof detail === 'string' && detail.trim()) return detail
  if (Array.isArray(detail)) {
    const first = detail[0] as { msg?: string } | undefined
    if (first?.msg) return first.msg.replace(/^Value error,\s*/i, '')
  }
  return 'Could not generate a breakdown.'
}

export async function requestBreakdown(task: string): Promise<BreakdownResponse> {
  let response: Response
  try {
    response = await fetch(`${apiBase()}/api/breakdown`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ task }),
    })
  } catch {
    throw new Error('Cannot reach the DONEFLOW API. Start the backend and try again.')
  }

  let payload: unknown = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) {
    const detail =
      payload && typeof payload === 'object' && 'detail' in payload
        ? (payload as { detail: unknown }).detail
        : null
    throw new Error(messageFromDetail(detail))
  }

  const data = payload as Partial<BreakdownResponse> | null
  if (!data?.breakdown || !data.task) {
    throw new Error('The API returned an unexpected breakdown.')
  }
  return { task: data.task, breakdown: data.breakdown }
}

export async function checkHealth() {
  try {
    const response = await fetch(`${apiBase()}/health`, { headers: { Accept: 'application/json' } })
    if (!response.ok) return false
    const payload = (await response.json()) as { status?: string }
    return payload.status === 'healthy'
  } catch {
    return false
  }
}
export async function transcribeAudio(
  audio: Blob,
  filename = 'recording.webm',
  languageCode = 'unknown',
): Promise<string> {
  const formData = new FormData()
  formData.append('file', audio, filename)
  formData.append('language_code', languageCode)

  let response: Response

  try {
    response = await fetch(`${apiBase()}/api/transcribe`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
      },
      body: formData,
    })
  } catch {
    throw new Error('Cannot reach the DONEFLOW API. Try again.')
  }

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    const detail =
      payload && typeof payload === 'object' && 'detail' in payload
        ? (payload as { detail: unknown }).detail
        : null

    throw new Error(messageFromDetail(detail))
  }

  const data = payload as { transcript?: string } | null

  if (!data?.transcript?.trim()) {
    throw new Error('No speech detected. Please try again.')
  }

  return data.transcript.trim()
}
export async function speakText(
  text: string,
  languageCode = 'en-IN',
  speaker = 'ritu',
): Promise<Blob> {
  let response: Response

  try {
    response = await fetch(`${apiBase()}/api/speak`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text,
        language_code: languageCode,
        speaker,
      }),
    })
  } catch {
    throw new Error('Cannot reach the DONEFLOW API. Try again.')
  }

  if (!response.ok) {
    const payload = await response.json().catch(() => null)
    throw new Error(
      messageFromDetail(payload?.detail ?? null),
    )
  }

  return response.blob()
}
export type PrismTaskInput = {
  id: string
  title: string
  priority: string
  deadline: string | null
  remaining_steps: number
}

export type PrismRecommendation = {
  recommended_task_id: string
  confidence: number
  probabilities: Record<string, number>
  model: string
}

export async function requestPrismPrioritization(
  tasks: PrismTaskInput[],
): Promise<PrismRecommendation> {
  let response: Response

  try {
    response = await fetch(`${apiBase()}/api/prism/prioritize`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ tasks }),
    })
  } catch {
    throw new Error('Cannot reach the DONEFLOW API. Try again.')
  }

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    const detail =
      payload && typeof payload === 'object' && 'detail' in payload
        ? (payload as { detail: unknown }).detail
        : null

    throw new Error(messageFromDetail(detail))
  }

  const data = payload as PrismRecommendation | null

  if (
    !data?.recommended_task_id ||
    typeof data.confidence !== 'number' ||
    !data.probabilities
  ) {
    throw new Error('Prism returned an unexpected response.')
  }

  return data
}

export type TranslationResult = {
  translated_text: string
  source_language_code: string
  request_id: string | null
  model: string
}

export async function translateText(
  text: string,
  targetLanguageCode: 'en-IN' | 'te-IN',
  sourceLanguageCode = 'auto',
): Promise<TranslationResult> {
  let response: Response

  try {
    response = await fetch(`${apiBase()}/api/translate`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text,
        source_language_code: sourceLanguageCode,
        target_language_code: targetLanguageCode,
        mode: 'modern-colloquial',
      }),
    })
  } catch {
    throw new Error('Cannot reach the DONEFLOW API. Try again.')
  }

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    const detail =
      payload && typeof payload === 'object' && 'detail' in payload
        ? (payload as { detail: unknown }).detail
        : null

    throw new Error(messageFromDetail(detail))
  }

  const data = payload as TranslationResult | null

  if (!data?.translated_text?.trim()) {
    throw new Error('Mayura returned an empty translation.')
  }

  return data
}

export type ExtractedDocumentTask = {
  title: string
  deadline: string
  priority: 'low' | 'medium' | 'high'
  details: string | null
}

export type DocumentExtractionJob = {
  job_id: string
  run_id: string | null
  status: string
  model: string
}

export type DocumentExtractionStatus = {
  job_id: string
  status: string
  progress: number | null
  result?: {
    result?: {
      document_title?: string
      tasks?: ExtractedDocumentTask[]
    }
  }
  error?: string
}

export async function uploadDocument(
  file: File,
): Promise<DocumentExtractionJob> {
  const formData = new FormData()
  formData.append('file', file)

  let response: Response

  try {
    response = await fetch(`${apiBase()}/api/documents/extract`, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: formData,
    })
  } catch {
    throw new Error('Cannot reach the DONEFLOW API. Try again.')
  }

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    const detail =
      payload && typeof payload === 'object' && 'detail' in payload
        ? (payload as { detail: unknown }).detail
        : null
    throw new Error(messageFromDetail(detail))
  }

  if (!payload?.job_id) {
    throw new Error('Document AI returned an unexpected response.')
  }

  return payload as DocumentExtractionJob
}

export async function getDocumentExtractionStatus(
  jobId: string,
): Promise<DocumentExtractionStatus> {
  let response: Response

  try {
    response = await fetch(
      `${apiBase()}/api/documents/${encodeURIComponent(jobId)}`,
      { headers: { Accept: 'application/json' } },
    )
  } catch {
    throw new Error('Cannot reach the DONEFLOW API. Try again.')
  }

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    const detail =
      payload && typeof payload === 'object' && 'detail' in payload
        ? (payload as { detail: unknown }).detail
        : null
    throw new Error(messageFromDetail(detail))
  }

  return payload as DocumentExtractionStatus
}

export type DictateResult = {
  text: string
  transcript: string
  degraded: unknown
  model: string | null
}

export async function dictateAudio(
  audio: Blob,
  filename = 'mission.webm',
  languageCode = 'unknown',
): Promise<DictateResult> {
  const formData = new FormData()
  formData.append('file', audio, filename)
  formData.append('language_code', languageCode)

  let response: Response

  try {
    response = await fetch(`${apiBase()}/api/dictate`, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: formData,
    })
  } catch {
    throw new Error('Cannot reach the DONEFLOW API. Try again.')
  }

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    const detail =
      payload && typeof payload === 'object' && 'detail' in payload
        ? (payload as { detail: unknown }).detail
        : null
    throw new Error(messageFromDetail(detail))
  }

  const data = payload as DictateResult | null

  if (!data?.text?.trim()) {
    throw new Error('Dictate could not produce clean text. Please try again.')
  }

  return data
}
