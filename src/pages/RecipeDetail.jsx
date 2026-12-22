import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getFavoriteIds, getMyRatings, loadRecipes, logCooked, setFavorite } from '../lib/api'
import { check } from '../lib/recommend'
import PhotoUpload from '../components/PhotoUpload'
import Icon from '../components/Icon'
import { fmtQty, mainOf, scaleIngredients, servingsFor } from '../lib/scale'

export default function RecipeDetail() {
  const { slug } = useParams()
  const nav = useNavigate()
  const { session, prefs, profile } = useAuth()
  const uid = session.user.id
  const [r, setR] = useState(undefined)
  const [err, setErr] = useState('')
  const [f, setF] = useState(1)
  const [fav, setFav] = useState(false)
  const [stars, setStars] = useState(0)
  const [msg, setMsg] = useState('')

  useEffect(() => { setF(1); loadRecipes().then((all) => setR(all.find((x) => x.slug === slug) || null)).catch((e) => setErr(e.message)) }, [slug])
  useEffect(() => {
    if (!r) return
    Promise.all([getFavoriteIds(), getMyRatings()]).then(([ids, rt]) => { setFav(ids.has(r.id)); setStars(rt[r.id] || 0) }).catch(() => {})
  }, [r?.id])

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

  const main = mainOf(r)
  const servings = servingsFor(r, f)
  const scaled = scaleIngredients(r, f)
  const nutrition = [['Calories', r.calories, 'kcal'], ['Protein', r.protein_g, 'g'], ['Carbs', r.carbs_g, 'g'], ['Fat', r.fat_g, 'g']]
  const circle = 'absolute top-4 grid h-11 w-11 place-items-center rounded-full bg-card shadow-md'

  async function toggleFav() {
    const next = !fav; setFav(next)
    try { await setFavorite(uid, r.id, next) } catch (e) { setFav(!next); setMsg(`Hindi na-save: ${e.message}`) }
  }
  async function cooked() {
    try { await logCooked(uid, r.id, servings, stars || null); setMsg('Naka-save na sa cooking history mo!') }
    catch (e) { setMsg(`Hindi na-save: ${e.message}`) }
  }

  return (
    <article className="-mx-5 -mt-8 md:mx-0 md:mt-0">
      <div className="relative">
        {r.image_url
          ? <img src={r.image_url} alt={r.name} className="h-72 w-full object-cover md:rounded-3xl" />
          : <div className="grid h-72 place-items-center bg-tint text-6xl md:rounded-3xl" aria-hidden="true">🍲</div>}
        <button className={`${circle} left-4`} aria-label="Back" onClick={() => nav(-1)}><Icon name="back" /></button>
        <button className={`${circle} right-4`} aria-label={fav ? 'Remove from favorites' : 'Save to favorites'} aria-pressed={fav} onClick={toggleFav}>
          <span className={`text-xl ${fav ? 'text-ac' : 'text-mut'}`}>{fav ? '♥' : '♡'}</span>
        </button>
      </div>

      <div className="relative -mt-7 space-y-6 rounded-t-[2rem] bg-bg px-5 pt-6 md:mt-4 md:px-0">
        {profile.is_admin && <PhotoUpload recipe={r} onDone={(url) => { r.image_url = url; setR({ ...r }) }} />}
        <header className="space-y-2">
          <h1 className="text-3xl">{r.name}</h1>
          <p className="text-mut">{r.description}</p>
          {!r.verified && <p className="text-xs text-mut">Unverified recipe: still waiting for a review.</p>}
        </header>

        <div className="grid grid-cols-3 gap-2 text-center">
          {[['Time', `${r.prep_minutes + r.cook_minutes} min`], ['Level', r.difficulty], ['Serves', servings]].map(([l, v]) => (
            <div key={l} className="card p-3"><div className="text-xs text-mut">{l}</div><div className="font-bold capitalize">{v}</div></div>
          ))}
        </div>

        <section className="card space-y-2 p-5">
          <h2 className="text-lg">Allergens</h2>
          <p>{r.allergens.length ? `Contains: ${r.allergens.map((a) => a.replace('_', ' ')).join(', ')}` : 'No declared allergens in the ingredient list.'}</p>
          <p className="text-xs text-mut">Packaged products and shared kitchens can cause cross-contamination. Always check the labels of what you buy.</p>
        </section>

        <section className="card space-y-3 p-5">
          <h2 className="text-lg">Serving calculator</h2>
          <label htmlFor="f" className="block font-semibold">
            {main.name}: {fmtQty(Number(main.quantity) * f, main.unit)} {main.unit} <span className="font-normal text-mut">(about {servings} servings)</span>
          </label>
          <input id="f" type="range" min="0.25" max="3" step="0.25" value={f} onChange={(e) => setF(+e.target.value)} className="w-full accent-[var(--ac)]" />
          <div className="flex items-center justify-between text-xs text-mut"><span>Konti</span><span>{f}x batch</span><span>Handaan</span></div>
          {f !== 1 && <button className="chip" onClick={() => setF(1)}>Reset to original</button>}
          {f > 1.5 && <p className="text-xs text-mut">Bigger batch: use a bigger pot and add a little cooking time. Seasonings do not scale fully, so taste first.</p>}
        </section>

        <Link to={`/recipes/${r.slug}/cook?f=${f}`} className="btn btn-ac w-full py-4 text-lg">Start cooking ({servings} servings)</Link>

        <section><h2 className="mb-2 text-lg">Ingredients</h2>
          <ul className="card divide-y divide-line">
            {scaled.map((i) => <li key={i.id} className="flex justify-between gap-3 px-5 py-3"><span>{i.name}{i.optional && <span className="tag ml-2">optional</span>}</span><span className="text-mut">{fmtQty(i.qty, i.unit)} {i.unit}</span></li>)}
          </ul>
        </section>

        {r.equipment.length > 0 && <section><h2 className="mb-2 text-lg">Equipment</h2><div className="flex flex-wrap gap-2">{r.equipment.map((e) => <span key={e} className="tag">{e}</span>)}</div></section>}

        <section><h2 className="mb-2 text-lg">Paano lutuin</h2>
          {profile.experience === 'beginner' && <p className="mb-3 text-sm text-mut">First time? Read all the steps once before you turn on the stove.</p>}
          <ol className="space-y-3">
            {r.steps.map((s) => <li key={s.step_no} className="card flex gap-3 p-4"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ac font-extrabold text-acink">{s.step_no}</span><span>{s.body}</span></li>)}
          </ol>
        </section>

        <section><h2 className="mb-2 text-lg">Nutrition per serving</h2>
          <div className="grid grid-cols-4 gap-2 text-center">
            {nutrition.map(([l, v, u]) => <div key={l} className="card p-3"><div className="font-display text-lg font-extrabold">{v ?? '?'}</div><div className="text-xs text-mut">{l} ({u})</div></div>)}
          </div>
          <p className="mt-2 text-sm">Whole batch ({servings} servings): about {Math.round(r.calories * servings)} kcal, {Math.round(r.protein_g * servings)}g protein, {Math.round(r.carbs_g * servings)}g carbs, {Math.round(r.fat_g * servings)}g fat.</p>
          <p className="mt-1 text-xs text-mut">Estimates only. Real values change with brands, portion size and how you cook.</p>
        </section>

        {r.tips && <section className="card p-5"><h2 className="text-lg">Tip</h2><p>{r.tips}</p></section>}

        <section className="card space-y-3 p-5">
          <h2 className="text-lg">Naluto mo na?</h2>
          <div className="flex gap-1" role="group" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((n) => <button key={n} className="chip" aria-pressed={stars >= n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setStars(n)}>★</button>)}
          </div>
          <button className="btn w-full" onClick={cooked}>Log it ({servings} servings)</button>
          {msg && <p role="status" className="text-sm">{msg}</p>}
        </section>
      </div>
    </article>
  )
}
