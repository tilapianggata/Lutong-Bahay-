import { NavLink, Outlet } from 'react-router-dom'
import Icon from './Icon'

const NAV = [
  ['/', 'Home', 'home'], ['/cook', 'What can I cook?', 'pot'], ['/recipes', 'Recipes', 'book'], ['/planner', 'Meal Planner', 'calendar'],
  ['/pantry', 'My Pantry', 'basket'], ['/favorites', 'Favorites', 'heart'], ['/profile', 'Profile', 'user'], ['/settings', 'Settings', 'sliders'],
]
const MOBILE = ['/', '/cook', '/recipes', '/planner', '/profile'] // Pantry and Favorites are reachable from Home and Profile

export default function Layout() {
  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-1 border-r border-line bg-card p-5 md:flex">
        <div className="mb-6 flex items-center gap-2 font-display text-2xl font-extrabold"><span className="h-3 w-3 rounded-full bg-ac" />Lutong Bahay</div>
        {NAV.map(([to, label, icon]) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex items-center gap-3 rounded-2xl px-4 py-3 font-semibold ${isActive ? 'bg-ac text-acink' : 'text-mut hover:text-ink'}`}>
            <Icon name={icon} />{label}
          </NavLink>
        ))}
      </aside>

      <main className="px-5 pb-32 pt-8 md:pb-12 md:pl-72 md:pr-8">
        <div className="mx-auto max-w-3xl"><Outlet /></div>
      </main>

      <nav aria-label="Main" className="fixed bottom-4 left-1/2 z-10 flex -translate-x-1/2 gap-1 rounded-full border border-line bg-card p-1.5 shadow-xl md:hidden" style={{ marginBottom: 'env(safe-area-inset-bottom)' }}>
        {NAV.filter((n) => MOBILE.includes(n[0])).map(([to, label, icon]) => (
          <NavLink key={to} to={to} end={to === '/'} aria-label={label} className={({ isActive }) => `grid h-12 w-14 place-items-center rounded-full transition ${isActive ? 'bg-ac text-acink' : 'text-mut'}`}>
            <Icon name={icon} />
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
