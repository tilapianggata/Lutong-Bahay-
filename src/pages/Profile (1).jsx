import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { savePreferences } from '../lib/api'
import PreferencesForm from '../components/PreferencesForm'

export default function Profile() {
  const { session, profile, prefs, refresh } = useAuth()
  const initial = { ...prefs, experience: profile.experience, equipment: profile.equipment, budget: profile.budget_per_meal, onboarded: true }
  return (
    <div className="space-y-6">
      <header><h1 className="text-3xl">Profile</h1><p className="text-mut">{session.user.email}</p>
        <p className="text-xs text-mut">Admin: {profile.is_admin ? 'yes' : 'no'} (build 3)</p></header>
      <div className="grid grid-cols-2 gap-3">
        <Link to="/pantry" className="btn">My Pantry</Link><Link to="/favorites" className="btn">Favorites</Link>
      </div>
      <PreferencesForm initial={initial} submitLabel="Save changes" onSave={async (v) => { await savePreferences(v); await refresh() }} />
      <button className="btn w-full" onClick={() => supabase.auth.signOut()}>Log out</button>
    </div>
  )
}
