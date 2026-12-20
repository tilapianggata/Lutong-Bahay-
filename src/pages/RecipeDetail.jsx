import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { loadRecipes } from '../lib/api'
import { check } from '../lib/recommend'

export default function RecipeDetail() {
  const { slug } = useParams()
  const { prefs, profile } = useAuth()
  const [r, setR] = useState(undefined)
  const [err, setErr] = useState('')
  useEffect(() => { loadRecipes().then((all) => setR(all.find((x) => x.slug === slug) || null)).catch((e) => setErr(e.message)) }, [slug])

  if (err) return <p role="alert">Hindi ma-load: {err}</p>
  if (r === undefined) return <p className="text-mut">Loading...</p>
  if (r === null) return <div className="space-y-3"><p>Wala kaming nakitang ganyang recipe.</p><Link className="btn" to="/recipes">Back to recipes</Link></div>

  const safety = check(r, prefs)
  if (!safety.ok) return (
    <div className="card space-y-3 p-6" role="alert">
      <h1 className="text-2xl">Hindi ito para sa iyo</h1>
      <p>{r.name} is hidden because: {safety.reasons.join('; ')}.</p>
      <Link className="btn" to="/recipes">Back to recipes</Link>
    </div>
  )

  const nutrition = [['Calories', r.calories, 'kcal'], ['Protein', r.protein_g, 'g'], ['Carbs', r.carbs_g, 'g'], ['Fat', r.fat_g, 'g']]
  return (
    <article className="space-y-6">
      <Link to="/recipes" className="text-sm font-bold text-mut underline">Back</Link>
      {r.image_url
        ? <img src={r.image_url} alt={r.name} className="h-56 w-full rounded-3xl object-cover" />
        : <div className="grid h-56 place-items-center rounded-3xl text-6xl" style={{ background: 'linear-gradient(135deg, var(--ac), var(--bg))' }} aria-hidden="true">🍲</div>}
      <header className="space-y-2">
        <h1 className="text-4xl">{r.name}</h1>
        <p className="text-mut">{r.description}</p>
        <div className="flex flex-wrap gap-2">
          <span className="tag">Prep {r.prep_minutes} min</span><span className="tag">Cook {r.cook_minutes} min</span>
          <span className="tag capitalize">{r.difficulty}</span><span className="tag">Serves {r.base_servings}</span>
        </div>
        {!r.verified && <p className="text-xs text-mut">Unverified recipe: still waiting for a review.</p>}
      </header>

      <section className="card space-y-2 p-5">
        <h2 className="text-xl">Allergens</h2>
        <p>{r.allergens.length ? `Contains: ${r.allergens.map((a) => a.replace('_', ' ')).join(', ')}` : 'No declared allergens in the ingredient list.'}</p>
        <p className="text-xs text-mut">Packaged products and shared kitchens can cause cross-contamination. Always check the labels of what you buy.</p>
      </section>

      <section><h2 className="mb-2 text-xl">Ingredients</h2>
        <ul className="card divide-y divide-line">
          {r.ings.map((i) => <li key={i.id} className="flex justify-between gap-3 px-5 py-3"><span>{i.name}{i.optional && <span className="tag ml-2">optional</span>}</span><span className="text-mut">{+i.quantity} {i.unit}</span></li>)}
        </ul>
      </section>

      {r.equipment.length > 0 && <section><h2 className="mb-2 text-xl">Equipment</h2><div className="flex flex-wrap gap-2">{r.equipment.map((e) => <span key={e} className="tag">{e}</span>)}</div></section>}

      <section><h2 className="mb-2 text-xl">Paano lutuin</h2>
        {profile.experience === 'beginner' && <p className="mb-3 text-sm text-mut">First time? Read all the steps once before you turn on the stove.</p>}
        <ol className="space-y-3">
          {r.steps.map((s) => <li key={s.step_no} className="card flex gap-3 p-4"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ac font-extrabold text-acink">{s.step_no}</span><span>{s.body}</span></li>)}
        </ol>
      </section>

      <section><h2 className="mb-2 text-xl">Nutrition per serving</h2>
        <div className="grid grid-cols-4 gap-2 text-center">
          {nutrition.map(([l, v, u]) => <div key={l} className="card p-3"><div className="font-display text-xl font-extrabold">{v ?? '?'}</div><div className="text-xs text-mut">{l} ({u})</div></div>)}
        </div>
        <p className="mt-2 text-xs text-mut">Estimates only. Real values change with brands, portion size and how you cook.</p>
      </section>

      {r.tips && <section className="card p-5"><h2 className="text-xl">Tip</h2><p>{r.tips}</p></section>}
    </article>
  )
}
