import { useEffect, useState } from 'react'
import { checkHealth } from '../lib/api.ts'
import { cn } from '../lib/cn.ts'
import type { Priority } from '../lib/types.ts'
import { useAppState } from '../state/AppState.tsx'
import { Glass, PageHeader, fieldClass } from '../components/ui.tsx'

const lengths = [15, 25, 50]

export default function Settings() {
  const { data, updateProfile, updatePreferences } = useAppState()
  const [apiOnline, setApiOnline] = useState<'checking' | 'online' | 'offline'>('checking')

  useEffect(() => {
    let active = true
    void checkHealth().then((ok) => {
      if (active) setApiOnline(ok ? 'online' : 'offline')
    })
    return () => {
      active = false
    }
  }, [])

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Settings"
        title="Make the room yours."
        body="Profile and preferences stay in localStorage on this browser. The Sarvam key stays on the server."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Glass className="space-y-4 p-5 sm:p-6">
          <h2 className="font-display text-2xl font-semibold">Profile</h2>
          <label className="block text-sm text-white/70" htmlFor="profile-name">
            Name
            <input
              id="profile-name"
              className={cn(fieldClass, 'mt-2')}
              value={data.profile.name}
              maxLength={40}
              placeholder="What should the dashboard call you?"
              onChange={(event) => updateProfile({ name: event.target.value })}
            />
          </label>
          <label className="block text-sm text-white/70" htmlFor="profile-intention">
            Intention
            <textarea
              id="profile-intention"
              className={cn(fieldClass, 'mt-2 min-h-28 resize-y')}
              value={data.profile.intention}
              maxLength={180}
              onChange={(event) => updateProfile({ intention: event.target.value })}
            />
          </label>
          <p className="text-xs text-white/40">Saved on this device as you type.</p>
        </Glass>

        <Glass className="space-y-4 p-5 sm:p-6">
          <h2 className="font-display text-2xl font-semibold">Preferences</h2>
          <label className="block text-sm text-white/70" htmlFor="default-priority">
            Default priority
            <select
              id="default-priority"
              className={cn(fieldClass, 'mt-2')}
              value={data.preferences.defaultPriority}
              onChange={(event) => updatePreferences({ defaultPriority: event.target.value as Priority })}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <fieldset>
            <legend className="text-sm text-white/70">Focus length</legend>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {lengths.map((minutes) => {
                const selected = data.preferences.pomodoroMinutes === minutes
                return (
                  <button
                    key={minutes}
                    type="button"
                    className={cn(
                      'rounded-2xl border px-3 py-3 text-sm',
                      selected
                        ? 'border-transparent bg-gradient-to-r from-[#7C3AED] to-[#2563EB]'
                        : 'border-white/10 bg-white/[0.03] text-white/70',
                    )}
                    onClick={() => updatePreferences({ pomodoroMinutes: minutes })}
                  >
                    {minutes} min
                  </button>
                )
              })}
            </div>
          </fieldset>
          <p className="text-xs text-white/40">New focus sessions use this length. The default is 25 minutes.</p>
        </Glass>
      </div>

      <Glass className="p-5 sm:p-6">
        <h2 className="font-display text-2xl font-semibold">Application</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs tracking-[0.16em] text-white/40 uppercase">Product</dt>
            <dd className="mt-1">DONEFLOW AI</dd>
          </div>
          <div>
            <dt className="text-xs tracking-[0.16em] text-white/40 uppercase">Track</dt>
            <dd className="mt-1">05 — Stop Procrastinating</dd>
          </div>
          <div>
            <dt className="text-xs tracking-[0.16em] text-white/40 uppercase">Model</dt>
            <dd className="mt-1">Sarvam 105B via server-side chat completions</dd>
          </div>
          <div>
            <dt className="text-xs tracking-[0.16em] text-white/40 uppercase">API</dt>
            <dd className="mt-1">
              {apiOnline === 'checking' ? 'Checking…' : apiOnline === 'online' ? 'Reachable' : 'Not reachable'}
            </dd>
          </div>
          <div>
            <dt className="text-xs tracking-[0.16em] text-white/40 uppercase">Persistence</dt>
            <dd className="mt-1">localStorage on this browser</dd>
          </div>
          <div>
            <dt className="text-xs tracking-[0.16em] text-white/40 uppercase">Version</dt>
            <dd className="mt-1">1.0.0</dd>
          </div>
        </dl>
      </Glass>
    </div>
  )
}
