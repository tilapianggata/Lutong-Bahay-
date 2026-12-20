import { NavLink, Outlet } from 'react-router-dom'
import Icon from './Icon'
import { toggleTheme } from '../lib/theme'

const NAV = [
  ['/', 'Home', 'home'], ['/cook', 'What can I cook?', 'pot'], ['/recipes', 'Recipes', 'book'],
  ['/planner', 'Meal Planner', 'calendar'], ['/pantry', 'My Pantry', 'basket'], ['/favorites', 'Favorites', 'heart'], ['/profile', 'Profile', 'user'],
]
const MOBILE = ['/', '/cook', '/recipes', '/planner', '/profile'] // Pantry + Favorites are reachable from Home and Profile

export default function Layout() {
  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-1 border-r border-line bg-card p-5 md:flex">
        <div className="mb-6 font-display text-2xl font-extrabold">Lutong Bahay</div>
        {NAV.map(([to, label, icon]) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex items-center gap-3 rounded-2xl px-4 py-3 font-bold ${isActive ? 'bg-ac text-acink' : 'text-mut hover:text-ink'}`}>
            <Icon name={icon} />{label}
          </NavLink>
        ))}
        <button onClick={toggleTheme} className="btn mt-auto"><Icon name="moon" />Light / dark</button>
      </aside>

      <main className="px-5 pb-32 pt-8 md:pb-12 md:pl-72 md:pr-8">
        <div className="mx-auto max-w-3xl"><Outlet /></div>
      </main>

      <nav aria-label="Main" className="fixed bottom-4 left-1/2 z-10 flex -translate-x-1/2 gap-1 rounded-full bg-card p-1.5 shadow-xl ring-1 ring-line md:hidden" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
        {NAV.filter((n) => MOBILE.includes(n[0])).map(([to, label, icon]) => (
          <NavLink key={to} to={to} end={to === '/'} aria-label={label} className={({ isActive }) => `grid h-12 w-12 place-items-center rounded-full ${isActive ? 'bg-ac text-acink' : 'text-mut'}`}>
            <Icon name={icon} />
          </NavLink>
        ))}
        <button onClick={toggleTheme} aria-label="Switch light or dark mode" className="grid h-12 w-12 place-items-center rounded-full text-mut"><Icon name="moon" /></button>
      </nav>
    </div>
  )
}
