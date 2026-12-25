const DURATION =
  /(?:\(|\[|—|–|-|:)\s*([^)\]—–-]{0,48}?\b\d+(?:\.\d+)?\s*(?:min|mins|minute|minutes|hr|hrs|hour|hours|day|days)\b[^)\]—–-]{0,24})\s*(?:\)|\])?\s*$/i

export function parseSteps(raw: string) {
  const text = raw.replace(/\r/g, '').replace(/\*\*/g, '').trim()
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  const steps: Array<{ title: string; duration: string }> = []

  for (const line of lines) {
    const numbered = line.match(/^(?:step\s*)?\d+[.)]\s+(.+)$/i)
    const bullet = line.match(/^[-*•]\s+(.+)$/)
    const body = numbered?.[1] ?? bullet?.[1]
    if (!body) continue
    const durationMatch = body.match(DURATION)
    const title = (durationMatch ? body.slice(0, durationMatch.index) : body)
      .replace(/[\s—–:-]+$/u, '')
      .trim()
    if (!title) continue
    steps.push({
      title,
      duration: durationMatch?.[1]?.trim() || 'Unspecified',
    })
  }

  if (steps.length > 0) return steps.slice(0, 12)
  if (!text) return []
  return [{ title: text.slice(0, 280), duration: 'Unspecified' }]
}
