import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { loadRecipes } from '../lib/api'
import { check } from '../lib/recommend'
import RecipeCard from '../components/RecipeCard'

export default function Recipes() {
  const { prefs } = useAuth()
  const [recipes, setRecipes] = useState(null)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  useEffect(() => { loadRecipes().then(setRecipes).catch((e) => setErr(e.message)) }, [])
  const safe = useMemo(() => (recipes || []).filter((r) => check(r, prefs).ok), [recipes, prefs])
  if (err) return <p role="alert">Hindi ma-load ang mga recipe: {err}</p>
  if (!recipes) return <p className="text-mut">Loading...</p>
  const list = safe.filter((r) => r.name.toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="space-y-5">
      <h1 className="text-3xl">Recipes</h1>
      <input className="field" type="search" placeholder="Search ulam" aria-label="Search recipes" value={q} onChange={(e) => setQ(e.target.value)} />
      {recipes.length > safe.length && <p className="text-sm text-mut">{recipes.length - safe.length} recipe(s) hidden because of your allergies or diet.</p>}
      <div className="grid gap-4 sm:grid-cols-2">{list.map((r) => <RecipeCard key={r.id} r={r} />)}</div>
      {!list.length && <p className="text-mut">Walang nakita. Try another word.</p>}
    </div>
  )
}
