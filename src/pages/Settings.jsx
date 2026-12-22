import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { savePreferences } from '../lib/api'
import { getTheme, setThemeMode } from '../lib/theme'
import PreferencesForm from '../components/PreferencesForm'
import Icon from '../components/Icon'

export default function Settings() {
  const { session, profile, prefs, refresh } = useAuth()
  const [mode, setMode] = useState(getTheme() || 'system')
  const initial = { ...prefs, experience: profile.experience, equipment: profile.equipment, budget: profile.budget_per_meal, onboarded: true }
  const pick = (m) => { setMode(m); setThemeMode(m) }
  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <Link to="/profile" className="inline-flex items-center gap-1 text-sm font-bold text-mut"><Icon name="back" className="h-4 w-4" />Profile</Link>
        <h1 className="text-3xl">Settings</h1>
      </header>

      <section className="space-y-3">
        <h2 className="text-xl">Appearance</h2>
        <div className="flex gap-2" role="group" aria-label="Theme">
          {[['light', 'Light'], ['dark', 'Dark'], ['system', 'Auto']].map(([k, l]) => <button key={k} className="chip flex-1" aria-pressed={mode === k} onClick={() => pick(k)}>{l}</button>)}
        </div>
        <p className="text-xs text-mut">Auto follows your phone&apos;s setting.</p>
      </section>

      <PreferencesForm initial={initial} submitLabel="Save changes" onSave={async (v) => { await savePreferences(v); await refresh() }} />

      <section className="card space-y-3 p-5">
        <h2 className="text-xl">Account</h2>
        <p className="text-sm text-mut">{session.user.email}</p>
        <button className="btn w-full" onClick={() => supabase.auth.signOut()}><Icon name="logout" className="h-5 w-5" />Log out</button>
      </section>
    </div>
  )
}
