import { useState } from 'react'
import { ArrowDownUp, Check, Copy, Languages, Loader2, Sparkles } from 'lucide-react'
import { translateText } from '../lib/api.ts'
import { Glass, PageHeader, buttonClass, fieldClass } from '../components/ui.tsx'

type Language = 'en-IN' | 'te-IN'

export default function LanguageBridge() {
  const [source, setSource] = useState<Language>('en-IN')
  const [text, setText] = useState('')
  const [translated, setTranslated] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const target: Language = source === 'en-IN' ? 'te-IN' : 'en-IN'

  function swapLanguages() {
    setSource(target)
    setText(translated)
    setTranslated(text)
    setError('')
  }

  async function handleTranslate() {
    if (!text.trim() || loading) return

    setLoading(true)
    setError('')
    setTranslated('')
    setCopied(false)

    try {
      const result = await translateText(text.trim(), target, source)
      setTranslated(result.translated_text)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Translation failed.')
    } finally {
      setLoading(false)
    }
  }

  async function copyTranslation() {
    if (!translated) return

    try {
      await navigator.clipboard.writeText(translated)
      setCopied(true)
    } catch {
      setError('Could not copy the translation.')
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Powered by Sarvam Mayura"
        title="Language Bridge"
        body="Move naturally between English and Telugu. Translate your task notes, instructions and everyday thoughts."
      />

      <Glass className="p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="grid size-11 place-items-center rounded-2xl bg-cyan-300/10 text-cyan-200">
              <Languages className="size-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold">Translation workspace</h2>
              <p className="mt-1 text-xs text-white/45">English ↔ తెలుగు</p>
            </div>
          </div>

          <span className="rounded-full border border-cyan-300/15 bg-cyan-300/[0.06] px-3 py-1.5 text-xs text-cyan-200">
            Mayura v1
          </span>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <div className="flex-1 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
            <p className="text-xs text-white/40">Translate from</p>
            <p className="mt-1 font-medium">{source === 'en-IN' ? 'English' : 'తెలుగు'}</p>
          </div>

          <button
            type="button"
            onClick={swapLanguages}
            disabled={!translated || loading}
            aria-label="Swap languages"
            className="grid size-11 place-items-center rounded-2xl border border-white/10 bg-white/5 text-white/75 transition hover:bg-white/10 disabled:opacity-40"
          >
            <ArrowDownUp className="size-4" />
          </button>

          <div className="flex-1 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
            <p className="text-xs text-white/40">Translate to</p>
            <p className="mt-1 font-medium">{target === 'te-IN' ? 'తెలుగు' : 'English'}</p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <div>
            <label htmlFor="bridge-source" className="mb-2 block text-sm text-white/65">
              Your text
            </label>
            <textarea
              id="bridge-source"
              className={`${fieldClass} min-h-52 resize-y`}
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={source === 'en-IN' ? 'Type your message in English...' : 'తెలుగులో మీ సందేశాన్ని టైప్ చేయండి...'}
              maxLength={1000}
            />
            <p className="mt-2 text-right text-xs text-white/35">{text.length}/1000</p>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-sm text-white/65">Translation</label>
              {translated && (
                <button
                  type="button"
                  onClick={() => void copyTranslation()}
                  className="inline-flex items-center gap-1.5 text-xs text-cyan-200 hover:text-white"
                >
                  {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              )}
            </div>

            <div className="min-h-52 rounded-2xl border border-white/10 bg-black/15 p-4">
              {loading ? (
                <div className="flex items-center gap-2 text-sm text-white/50">
                  <Loader2 className="size-4 animate-spin" />
                  Translating with Mayura...
                </div>
              ) : translated ? (
                <p className="whitespace-pre-wrap text-sm leading-7">{translated}</p>
              ) : (
                <p className="text-sm text-white/30">Your translated text will appear here.</p>
              )}
            </div>
          </div>
        </div>

        {error && <p className="mt-4 text-sm text-rose-200" role="alert">{error}</p>}

        <button
          type="button"
          className={`${buttonClass} mt-5 w-full sm:w-auto`}
          onClick={() => void handleTranslate()}
          disabled={!text.trim() || loading}
        >
          {loading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
          {loading ? 'Translating...' : 'Translate with Mayura'}
        </button>
      </Glass>
    </div>
  )
}
