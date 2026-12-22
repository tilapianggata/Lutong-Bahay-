import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import Icon from '../components/Icon'

const ROWS = [['/favorites', 'Favorites and cooking history', 'heart'], ['/pantry', 'My Pantry', 'basket'], ['/planner', 'Meal Planner', 'calendar'], ['/settings', 'Settings', 'sliders']]

export default function Profile() {
  const { session, profile, prefs } = useAuth()
  const name = profile.display_name || session.user.email
  const avoid = [...prefs.allergies.map((a) => a.replace('_', ' ')), ...prefs.other]
  return (
    <div className="space-y-6">
      <header className="flex flex-col items-center gap-2 pt-2 text-center">
        <div className="grid h-20 w-20 place-items-center rounded-full bg-ac text-3xl font-extrabold uppercase text-acink" aria-hidden="true">{name[0]}</div>
        <h1 className="text-2xl">{name}</h1>
        <p className="text-sm text-mut">{session.user.email}</p>
        <div className="flex flex-wrap justify-center gap-2 pt-1">
          <span className="tag capitalize">{profile.experience}</span>
          <span className="tag capitalize">{prefs.diet.replace('_', ' ')}</span>
          <span className="tag">{avoid.length ? `Avoids: ${avoid.join(', ')}` : 'No allergies'}</span>
        </div>
      </header>
      <div className="space-y-3">
        {ROWS.map(([to, label, icon]) => (
          <Link key={to} to={to} className="row"><Icon name={icon} className="h-5 w-5 text-ac" /><span className="flex-1">{label}</span><Icon name="chevron" className="h-5 w-5 text-mut" /></Link>
        ))}
      </div>
      <button className="btn w-full" onClick={() => supabase.auth.signOut()}><Icon name="logout" className="h-5 w-5" />Log out</button>
    </div>
  )
}
