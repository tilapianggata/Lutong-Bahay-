import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getFavoriteIds, getHistory, getMyRatings, loadRecipes } from '../lib/api'
import { check } from '../lib/recommend'
import RecipeCard from '../components/RecipeCard'

export default function Favorites() {
  const { prefs } = useAuth()
  const [tab, setTab] = useState('fav')
  const [d, setD] = useState(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    Promise.all([loadRecipes(), getFavoriteIds(), getHistory(), getMyRatings()])
      .then(([recipes, favs, hist, rt]) => setD({ recipes, favs, hist, rt })).catch((e) => setErr(e.message))
  }, [])
  if (err) return <p role="alert">Hindi ma-load: {err}</p>
  if (!d) return <p className="text-mut">Loading...</p>

  const by = Object.fromEntries(d.recipes.map((r) => [r.id, r]))
  const safe = (r) => r && check(r, prefs).ok
  const favs = d.recipes.filter((r) => d.favs.has(r.id) && safe(r))
  const hidden = d.recipes.filter((r) => d.favs.has(r.id) && !safe(r)).length
  return (
    <div className="space-y-5">
      <h1 className="text-3xl">Favorites</h1>
      <div className="flex gap-2">
        <button className="chip" aria-pressed={tab === 'fav'} onClick={() => setTab('fav')}>Favorites</button>
        <button className="chip" aria-pressed={tab === 'hist'} onClick={() => setTab('hist')}>Cooking history</button>
      </div>
      {tab === 'fav' && <>
        {hidden > 0 && <p className="text-sm text-mut">{hidden} favorite(s) hidden because of your allergies or diet.</p>}
        <div className="grid gap-4 sm:grid-cols-2">{favs.map((r) => <RecipeCard key={r.id} r={r} />)}</div>
        {!favs.length && <p className="text-mut">Wala pang paborito. Tap ♡ Save sa kahit anong recipe.</p>}
      </>}
      {tab === 'hist' && <>
        <ul className="space-y-3">
          {d.hist.filter((h) => by[h.recipe_id]).map((h) => {
            const r = by[h.recipe_id]
            return (
              <li key={h.id} className="card flex items-center justify-between gap-3 p-4">
                <div>
                  {safe(r) ? <Link to={`/recipes/${r.slug}`} className="font-bold">{r.name}</Link> : <span className="font-bold">Hidden recipe</span>}
                  <p className="text-xs text-mut">{new Date(h.cooked_at).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })}, {h.servings} servings</p>
                </div>
                <span aria-label={`${d.rt[h.recipe_id] || 0} stars`} className="text-ac">{'★'.repeat(d.rt[h.recipe_id] || 0)}</span>
              </li>
            )
          })}
        </ul>
        {!d.hist.length && <p className="text-mut">Wala pang naluto. Open a recipe and tap &ldquo;Log it&rdquo;.</p>}
      </>}
    </div>
  )
}
