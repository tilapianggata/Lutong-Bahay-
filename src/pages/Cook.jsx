import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { loadIngredients, loadRecipes } from '../lib/api'
import { check, rank } from '../lib/recommend'
import { CATEGORIES } from '../lib/constants'
import { AI_ENABLED } from '../lib/flags'
import RecipeCard from '../components/RecipeCard'
import ScanButton from '../components/ScanButton'
import Icon from '../components/Icon'

export default function Cook() {
  const { prefs, profile } = useAuth()
  const [params] = useSearchParams()
  const [recipes, setRecipes] = useState(null)
  const [ings, setIngs] = useState([])
  const [err, setErr] = useState('')
  const [have, setHave] = useState(new Set())
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('all')
  const [staples, setStaples] = useState(true)
  const [pick, setPick] = useState(null)
  const [sheet, setSheet] = useState(false)

  useEffect(() => { Promise.all([loadRecipes(), loadIngredients()]).then(([r, i]) => { setRecipes(r); setIngs(i) }).catch((e) => setErr(e.message)) }, [])
  const safe = useMemo(() => (recipes || []).filter((r) => check(r, prefs).ok), [recipes, prefs])
  const results = useMemo(() => rank(safe, have, staples, profile.experience), [safe, have, staples, profile.experience])

  function surprise() {
    const pool = results.length ? results.slice(0, 5) : safe.map((r) => ({ r, reason: 'A random pick that fits your allergies and diet.' }))
    setPick(pool.length ? pool[Math.floor(Math.random() * pool.length)] : false)
  }
  useEffect(() => { if (recipes && params.get('surprise')) surprise() }, [recipes]) // eslint-disable-line

  const toggle = (id) => setHave((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })
  const shown = ings.filter((i) => (cat === 'all' || i.category === cat) && i.name.toLowerCase().includes(q.toLowerCase()))
  const chosen = ings.filter((i) => have.has(i.id))

  if (err) return <p role="alert">Hindi ma-load ang mga recipe: {err}</p>
  if (!recipes) return <p className="text-mut">Loading...</p>
  return (
    <div className="space-y-5">
      <header><h1 className="text-3xl">What can I cook?</h1><p className="text-mut">Piliin ang meron ka sa bahay.</p></header>

      <div className="flex gap-2">
        <button className="btn btn-ac flex-1" onClick={() => setSheet(true)}><Icon name="plus" className="h-5 w-5" />Pick ingredients{have.size ? ` (${have.size})` : ''}</button>
        <button className="btn" onClick={surprise}>Surprise me!</button>
      </div>
      {AI_ENABLED && <ScanButton ings={ings} onAdd={(ids) => setHave((s) => new Set([...s, ...ids]))} />}

      {chosen.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {chosen.map((i) => <button key={i.id} className="chip" aria-label={`Remove ${i.name}`} onClick={() => toggle(i.id)}>{i.name} ✕</button>)}
          <button className="text-sm font-bold text-ac" onClick={() => setHave(new Set())}>Clear all</button>
        </div>
      )}
      <label className="flex items-center gap-2 text-sm text-mut"><input type="checkbox" checked={staples} onChange={(e) => setStaples(e.target.checked)} className="h-5 w-5 accent-[var(--ac)]" />Assume I have the basics (bawang, sibuyas, toyo, suka, asin, paminta, mantika, patis)</label>

      {pick !== null && (
        <section className="space-y-3" aria-live="polite">
          <h2 className="text-xl">Surprise!</h2>
          {pick ? <RecipeCard r={pick.r} note={pick.reason} /> : <p className="text-mut">Walang pasok sa diet at allergies mo. Try changing your ingredients.</p>}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-xl">{have.size ? `${results.length} ulam you can make` : 'Your matches'}</h2>
        {!have.size && <p className="text-mut">Wala ka pa bang pinipili? Hangin lang ang sangkap niyan.</p>}
        {have.size > 0 && !results.length && <p className="text-mut">Walang match. Add more ingredients.</p>}
        {results.map(({ r, pct, reason }) => <RecipeCard key={r.id} r={r} badge={`${Math.round(pct * 100)}%`} note={reason} />)}
      </section>

      {sheet && (
        <div role="dialog" aria-modal="true" aria-label="Pick ingredients" className="fixed inset-0 z-30 flex items-end bg-black/60 md:items-center md:justify-center" onClick={() => setSheet(false)}>
          <div className="flex max-h-[85vh] w-full flex-col rounded-t-3xl bg-bg md:max-w-lg md:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <div className="space-y-3 p-5 pb-2">
              <div className="flex items-center justify-between"><h2 className="text-xl">Pick ingredients</h2><button className="grid h-10 w-10 place-items-center rounded-full border border-line bg-card" aria-label="Close" onClick={() => setSheet(false)}><Icon name="close" className="h-5 w-5" /></button></div>
              <input className="field" type="search" placeholder="Search ingredient" aria-label="Search ingredient" value={q} onChange={(e) => setQ(e.target.value)} />
              <div className="flex gap-2 overflow-x-auto pb-1">
                {[['all', 'All'], ...CATEGORIES].map(([k, l]) => <button key={k} className="chip shrink-0" aria-pressed={cat === k} onClick={() => setCat(k)}>{l}</button>)}
              </div>
            </div>
            <div className="flex-1 overflow-auto px-5 pb-3">
              <div className="flex flex-wrap gap-2">
                {shown.map((i) => <button key={i.id} className="chip" aria-pressed={have.has(i.id)} onClick={() => toggle(i.id)}>{i.name}</button>)}
                {!shown.length && <p className="text-mut">Wala niyan sa listahan namin (pa).</p>}
              </div>
            </div>
            <div className="p-5 pt-2"><button className="btn btn-ac w-full" onClick={() => setSheet(false)}>Done{have.size ? ` (${have.size} selected)` : ''}</button></div>
          </div>
        </div>
      )}
    </div>
  )
}
