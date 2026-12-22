import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { loadRecipes } from '../lib/api'
import { check } from '../lib/recommend'
import { FILTERS } from '../lib/filters'
import Icon from '../components/Icon'

const photo = (url) => (url ? { backgroundImage: `url(${url})` } : undefined)

export default function Home() {
  const { profile, prefs } = useAuth()
  const nav = useNavigate()
  const [recipes, setRecipes] = useState(null)
  const [q, setQ] = useState('')
  useEffect(() => { loadRecipes().then(setRecipes).catch(() => setRecipes([])) }, [])
  const safe = useMemo(() => (recipes || []).filter((r) => check(r, prefs).ok), [recipes, prefs])
  const popular = [...safe.filter((r) => r.image_url), ...safe.filter((r) => !r.image_url)].slice(0, 6)
  const name = profile.display_name || 'kaibigan'

  return (
    <div className="space-y-7">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-full bg-ac text-lg font-extrabold uppercase text-acink" aria-hidden="true">{name[0]}</div>
          <div><p className="text-xs text-mut">Kumusta,</p><p className="font-bold">{name}</p></div>
        </div>
        <Link to="/settings" aria-label="Settings" className="grid h-11 w-11 place-items-center rounded-full border border-line bg-card"><Icon name="sliders" /></Link>
      </header>

      <h1 className="text-4xl">Anong ulam<br />today?</h1>

      <form onSubmit={(e) => { e.preventDefault(); nav(`/recipes?q=${encodeURIComponent(q.trim())}`) }} className="flex items-center gap-2 rounded-full border border-line bg-card p-1.5 pl-5">
        <input className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-mut" placeholder="Hanap ng ulam..." aria-label="Search recipes" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="grid h-11 w-11 place-items-center rounded-full bg-ac text-acink" aria-label="Search"><Icon name="search" /></button>
      </form>

      <div className="flex justify-between gap-2" role="list" aria-label="Categories">
        {FILTERS.map((f) => {
          const cover = safe.find((r) => f.test(r) && r.image_url)
          return (
            <Link key={f.id} role="listitem" to={`/recipes?f=${f.id}`} className="flex flex-1 flex-col items-center gap-2 text-xs font-semibold">
              <span className="grid h-16 w-16 place-items-center rounded-full border border-line bg-tint bg-cover bg-center text-lg font-extrabold text-mut" style={photo(cover?.image_url)}>{cover ? '' : f.label[0]}</span>
              {f.label}
            </Link>
          )
        })}
      </div>

      <Link to="/cook" className="flex items-center justify-between rounded-3xl bg-ac p-6 text-acink">
        <div><h2 className="text-2xl">What can I cook?</h2><p className="text-sm opacity-90">Pili ng sangkap, kami na bahala.</p></div>
        <span className="grid h-12 w-12 place-items-center rounded-full bg-card text-ink"><Icon name="chevron" /></span>
      </Link>

      {popular.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-end justify-between"><h2 className="text-xl">Popular today</h2><Link to="/recipes" className="text-sm font-bold text-ac">See all</Link></div>
          <div className="-mx-5 flex snap-x gap-4 overflow-x-auto px-5 pb-2">
            {popular.map((r) => (
              <Link key={r.id} to={`/recipes/${r.slug}`} className="card w-44 shrink-0 snap-start space-y-3 p-4 text-center">
                <div className="mx-auto grid h-28 w-28 place-items-center rounded-full bg-tint bg-cover bg-center text-4xl" style={photo(r.image_url)} aria-hidden="true">{r.image_url ? '' : '🍲'}</div>
                <h3 className="line-clamp-2 text-sm">{r.name}</h3>
                <span className="inline-block rounded-full bg-ac px-4 py-1.5 text-xs font-bold text-acink">Let&apos;s cook</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="grid gap-3">
        <Link to="/cook?surprise=1" className="row justify-between">Surprise me!<Icon name="chevron" className="h-5 w-5 text-mut" /></Link>
        <Link to="/planner" className="row justify-between">Meal Planner<Icon name="chevron" className="h-5 w-5 text-mut" /></Link>
        <Link to="/favorites" className="row justify-between">Favorites<Icon name="chevron" className="h-5 w-5 text-mut" /></Link>
      </div>
    </div>
  )
}
