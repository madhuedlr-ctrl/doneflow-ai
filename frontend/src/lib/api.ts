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