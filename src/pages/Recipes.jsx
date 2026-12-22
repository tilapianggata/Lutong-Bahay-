import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { loadRecipes } from '../lib/api'
import { check } from '../lib/recommend'
import { FILTERS } from '../lib/filters'
import RecipeCard from '../components/RecipeCard'

const PAGE = 20

export default function Recipes() {
  const { prefs } = useAuth()
  const [sp] = useSearchParams()
  const [recipes, setRecipes] = useState(null)
  const [err, setErr] = useState('')
  const [q, setQ] = useState(sp.get('q') || '')
  const [f, setF] = useState(sp.get('f') || 'all')
  const [limit, setLimit] = useState(PAGE)
  useEffect(() => { loadRecipes().then(setRecipes).catch((e) => setErr(e.message)) }, [])
  const safe = useMemo(() => (recipes || []).filter((r) => check(r, prefs).ok), [recipes, prefs])
  const active = FILTERS.find((x) => x.id === f)
  const list = safe.filter((r) => r.name.toLowerCase().includes(q.toLowerCase()) && (!active || active.test(r)))

  if (err) return <p role="alert">Hindi ma-load ang mga recipe: {err}</p>
  if (!recipes) return <p className="text-mut">Loading...</p>
  return (
    <div className="space-y-5">
      <header><h1 className="text-3xl">Recipes</h1><p className="text-mut">{safe.length} ulam na pwede sa iyo</p></header>
      <input className="field" type="search" placeholder="Hanap ng ulam" aria-label="Search recipes" value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE) }} />
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[{ id: 'all', label: 'Lahat' }, ...FILTERS].map((x) => <button key={x.id} className="chip shrink-0" aria-pressed={f === x.id} onClick={() => { setF(x.id); setLimit(PAGE) }}>{x.label}</button>)}
      </div>
      {recipes.length > safe.length && <p className="text-sm text-mut">{recipes.length - safe.length} recipe(s) hidden because of your allergies or diet.</p>}
      <div className="space-y-3">{list.slice(0, limit).map((r) => <RecipeCard key={r.id} r={r} />)}</div>
      {list.length > limit && <button className="btn w-full" onClick={() => setLimit(limit + PAGE)}>Show more ({list.length - limit})</button>}
      {!list.length && <p className="text-mut">Walang nakita. Try another word or filter.</p>}
    </div>
  )
}
