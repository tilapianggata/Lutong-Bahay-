import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Icon from '../components/Icon'

const TILES = [['/recipes', 'Recipes', 'book'], ['/planner', 'Meal Planner', 'calendar'], ['/pantry', 'My Pantry', 'basket'], ['/favorites', 'Favorites', 'heart']]

export default function Home() {
  const { profile } = useAuth()
  return (
    <div className="space-y-6">
      <header>
        <p className="text-mut">Kumusta, {profile.display_name || 'kaibigan'}!</p>
        <h1 className="text-4xl">Anong ulam, boss?</h1>
      </header>
      <Link to="/cook" className="card flex items-center justify-between p-6" style={{ background: 'var(--ac)', color: 'var(--acink)' }}>
        <div><h2 className="text-2xl">What can I cook?</h2><p className="text-sm">Pick your ingredients, we find the ulam.</p></div>
        <Icon name="pot" className="h-10 w-10" />
      </Link>
      <Link to="/cook?surprise=1" className="btn w-full">Surprise me!</Link>
      <div className="grid grid-cols-2 gap-3">
        {TILES.map(([to, label, icon]) => (
          <Link key={to} to={to} className="card flex flex-col gap-2 p-4 font-bold"><Icon name={icon} />{label}</Link>
        ))}
      </div>
    </div>
  )
}
