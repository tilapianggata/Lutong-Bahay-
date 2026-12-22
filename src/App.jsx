import { Navigate, Route, Routes } from 'react-router-dom'
import { configured, supabase } from './lib/supabase'
import { useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import Auth from './pages/Auth'
import Onboarding from './pages/Onboarding'
import Home from './pages/Home'
import Cook from './pages/Cook'
import Recipes from './pages/Recipes'
import RecipeDetail from './pages/RecipeDetail'
import Profile from './pages/Profile'
import ComingSoon from './pages/ComingSoon'
import Planner from './pages/Planner'
import CookMode from './pages/CookMode'
import Settings from './pages/Settings'
import Favorites from './pages/Favorites'

const Screen = ({ children }) => <div className="grid min-h-screen place-items-center p-6 text-center"><div className="max-w-md space-y-3">{children}</div></div>

function Gate() {
  const { session, profile, loading, error } = useAuth()
  if (loading) return <Screen><p className="text-mut">Nagluluto pa... (loading)</p></Screen>
  if (!session) return <Navigate to="/welcome" replace />
  if (error || !profile) return (
    <Screen>
      <h1 className="text-2xl">Hindi ma-load ang profile mo</h1>
      <p className="text-mut">For your safety we do not show recipes until your allergy settings load. {error}</p>
      <button className="btn btn-ac" onClick={() => window.location.reload()}>Try again</button>
      <button className="btn" onClick={() => supabase.auth.signOut()}>Log out</button>
    </Screen>
  )
  if (!profile.onboarded) return <Navigate to="/onboarding" replace />
  return <Layout />
}

export default function App() {
  if (!configured) return (
    <Screen>
      <h1 className="text-2xl">Setup needed</h1>
      <p className="text-mut">Copy <code>.env.example</code> to <code>.env</code>, paste your Supabase URL and anon key, then restart <code>npm run dev</code>.</p>
    </Screen>
  )
  return (
    <Routes>
      <Route path="/welcome" element={<Auth />} />
      <Route path="/onboarding" element={<Onboarding />} />
      <Route element={<Gate />}>
        <Route path="/" element={<Home />} />
        <Route path="/cook" element={<Cook />} />
        <Route path="/recipes" element={<Recipes />} />
        <Route path="/recipes/:slug" element={<RecipeDetail />} />
        <Route path="/recipes/:slug/cook" element={<CookMode />} />
        <Route path="/planner" element={<Planner />} />
        <Route path="/pantry" element={<ComingSoon title="My Pantry" phase="Phase 3" />} />
        <Route path="/favorites" element={<Favorites />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
