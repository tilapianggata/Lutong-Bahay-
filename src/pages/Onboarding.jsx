import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import PreferencesForm from '../components/PreferencesForm'
import { savePreferences } from '../lib/api'

export default function Onboarding() {
  const { session, profile, prefs, loading, refresh } = useAuth()
  const nav = useNavigate()
  if (loading) return null
  if (!session) return <Navigate to="/welcome" replace />
  if (!profile) return <Navigate to="/" replace />
  if (profile.onboarded) return <Navigate to="/" replace />
  const initial = { ...prefs, experience: profile.experience, equipment: profile.equipment, budget: profile.budget_per_meal, onboarded: false }
  return (
    <div className="mx-auto max-w-lg p-6 pt-10">
      <PreferencesForm wizard initial={initial} submitLabel="Tara, magluto na!"
        onSave={async (v) => { await savePreferences(v); await refresh(); nav('/', { replace: true }) }} />
    </div>
  )
}
