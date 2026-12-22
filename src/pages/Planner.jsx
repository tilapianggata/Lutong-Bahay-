import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { clearSlot, clearWeek, ensurePlan, getHistory, getPlan, loadRecipes, setSlots } from '../lib/api'
import { check } from '../lib/recommend'
import { fmtQty, mainOf } from '../lib/scale'
import Icon from '../components/Icon'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const MEALS = ['breakfast', 'lunch', 'dinner']
const LABEL = { breakfast: ['Almusal', 'Breakfast'], lunch: ['Tanghalian', 'Lunch'], dinner: ['Hapunan', 'Dinner'] }
const LV = { beginner: 0, intermediate: 1, advanced: 2, professional: 3 }
const todayIdx = () => (new Date().getDay() + 6) % 7

function weekStartFor(offset) {
  const d = new Date(); d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() - todayIdx() + offset * 7)
  return d.toLocaleDateString('en-CA') // YYYY-MM-DD, Monday of that week
}
const dayDate = (ws, i) => { const d = new Date(`${ws}T12:00:00`); d.setDate(d.getDate() + i); return d }
const dayLabel = (ws, i) => dayDate(ws, i).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })
const readPlan = async (w) => { const p = await getPlan(w); return p ? { id: p.id, items: p.meal_plan_items } : { id: null, items: [] } }

export default function Planner() {
  const { session, prefs, profile } = useAuth()
  const uid = session.user.id
  const [offset, setOffset] = useState(0)
  const ws = weekStartFor(offset)
  const [day, setDay] = useState(todayIdx())
  const [recipes, setRecipes] = useState(null)
  const [hist, setHist] = useState([])
  const [plan, setPlan] = useState({ id: null, items: [] })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [picker, setPicker] = useState(null)
  const [q, setQ] = useState('')
  const [view, setView] = useState('plan')
  const [bought, setBought] = useState(new Set())

  useEffect(() => { Promise.all([loadRecipes(), getHistory()]).then(([r, h]) => { setRecipes(r); setHist(h) }).catch((e) => setErr(e.message)) }, [])
  useEffect(() => { setDay(offset === 0 ? todayIdx() : 0) }, [offset])
  useEffect(() => {
    let on = true
    readPlan(ws).then((p) => on && setPlan(p)).catch((e) => setErr(e.message))
    try { setBought(new Set(JSON.parse(localStorage.getItem(`grocery:${ws}`) || '[]'))) } catch { setBought(new Set()) }
    return () => { on = false }
  }, [ws])

  const by = useMemo(() => Object.fromEntries((recipes || []).map((r) => [r.id, r])), [recipes])
  const safe = useMemo(() => (recipes || []).filter((r) => check(r, prefs).ok), [recipes, prefs])
  const slot = (d, m) => plan.items.find((i) => i.day_of_week === d && i.meal_type === m)
  const dayCount = (d) => plan.items.filter((i) => i.day_of_week === d).length

  async function run(fn) {
    setBusy(true); setErr('')
    try { await fn(); setPlan(await readPlan(ws)) } catch (e) { setErr(e.message) }
    setBusy(false)
  }
  const planId = async () => plan.id || ensurePlan(uid, ws)
  const assign = (d, m, rid) => run(async () => { await setSlots(await planId(), [{ day: d, meal: m, recipe_id: rid }]); setPicker(null) })
  const remove = (item) => run(async () => { await clearSlot(item.id); setPicker(null) })

  // Fill empty meals: fewest repeats this week first, skip what you cooked in the last 7 days, avoid the same main ingredient back to back.
  const fill = () => run(async () => {
    const used = {}, rows = []
    const recent = new Set(hist.filter((h) => Date.now() - new Date(h.cooked_at) < 7 * 864e5).map((h) => h.recipe_id))
    plan.items.forEach((i) => { used[i.recipe_id] = (used[i.recipe_id] || 0) + 1 })
    let last = null
    for (let d = 0; d < 7; d++) {
      const today = new Set(plan.items.filter((i) => i.day_of_week === d).map((i) => i.recipe_id))
      for (const m of MEALS) {
        const ex = slot(d, m)
        if (ex) { last = by[ex.recipe_id] ? mainOf(by[ex.recipe_id]).name : null; continue }
        const cands = safe.filter((r) => r.meal_types.includes(m) && !today.has(r.id))
        if (!cands.length) continue
        let best = null, bs = Infinity
        for (const r of cands) {
          const s = (used[r.id] || 0) * 10 + (recent.has(r.id) ? 3 : 0) + Math.max(0, LV[r.difficulty] - LV[profile.experience]) * 2 + (mainOf(r).name === last ? 4 : 0) + Math.random() * 2
          if (s < bs) { bs = s; best = r }
        }
        rows.push({ day: d, meal: m, recipe_id: best.id })
        used[best.id] = (used[best.id] || 0) + 1; today.add(best.id); last = mainOf(best).name
      }
    }
    if (rows.length) await setSlots(await planId(), rows)
  })
  const copyLast = () => run(async () => {
    const prev = await readPlan(weekStartFor(offset - 1))
    const rows = prev.items.filter((i) => !slot(i.day_of_week, i.meal_type) && by[i.recipe_id] && check(by[i.recipe_id], prefs).ok)
      .map((i) => ({ day: i.day_of_week, meal: i.meal_type, recipe_id: i.recipe_id }))
    if (rows.length) await setSlots(await planId(), rows)
  })
  const wipe = () => { if (plan.id && window.confirm('Burahin lahat ng meals this week?')) run(() => clearWeek(plan.id)) }

  const grocery = useMemo(() => {
    const agg = {}
    plan.items.forEach((it) => {
      const r = by[it.recipe_id]
      if (!r || !check(r, prefs).ok) return // never list ingredients of a recipe that is unsafe for you
      r.ings.filter((i) => !i.optional).forEach((i) => {
        const k = `${i.name}|${i.unit}`
        agg[k] = agg[k] || { k, name: i.name, unit: i.unit, qty: 0, staple: i.is_staple }
        agg[k].qty += Number(i.quantity)
      })
    })
    return Object.values(agg).sort((a, b) => a.name.localeCompare(b.name))
  }, [plan, by, prefs])
  function tick(k) {
    const n = new Set(bought); n.has(k) ? n.delete(k) : n.add(k)
    setBought(n)
    try { localStorage.setItem(`grocery:${ws}`, JSON.stringify([...n])) } catch { /* ignore */ }
  }

  if (!recipes) return err ? <p role="alert">Hindi ma-load: {err}</p> : <p className="text-mut">Loading...</p>
  const Row = ({ g }) => (
    <li><label className="card flex items-center gap-3 p-3"><input type="checkbox" className="h-5 w-5 accent-[var(--ac)]" checked={bought.has(g.k)} onChange={() => tick(g.k)} />
      <span className={`flex-1 ${bought.has(g.k) ? 'text-mut line-through' : ''}`}>{g.name}</span><span className="text-sm text-mut">{fmtQty(g.qty, g.unit)} {g.unit}</span></label></li>
  )
  const options = picker ? safe.filter((r) => r.name.toLowerCase().includes(q.toLowerCase())).sort((a, b) => Number(b.meal_types.includes(picker.m)) - Number(a.meal_types.includes(picker.m))) : []
  const planned = plan.items.length

  return (
    <div className="space-y-5">
      <header><h1 className="text-3xl">Meal Planner</h1><p className="text-mut">Isang linggong ulam, isang tap lang.</p></header>

      <div className="flex items-center justify-between">
        <button className="grid h-11 w-11 place-items-center rounded-full border border-line bg-card" aria-label="Previous week" onClick={() => setOffset(offset - 1)}><Icon name="back" /></button>
        <div className="text-center font-bold">{dayLabel(ws, 0)} to {dayLabel(ws, 6)}<div className="text-xs font-normal text-mut">{offset === 0 ? 'This week' : offset === 1 ? 'Next week' : offset === -1 ? 'Last week' : ''}</div></div>
        <button className="grid h-11 w-11 place-items-center rounded-full border border-line bg-card" aria-label="Next week" onClick={() => setOffset(offset + 1)}><Icon name="chevron" /></button>
      </div>

      <div className="flex gap-2">
        <button className="chip" aria-pressed={view === 'plan'} onClick={() => setView('plan')}>Plan</button>
        <button className="chip" aria-pressed={view === 'groc'} onClick={() => setView('groc')}>Grocery list</button>
      </div>
      {err && <p role="alert" className="text-sm">{err}</p>}

      {view === 'plan' && <>
        <div className="flex justify-between gap-1.5" role="tablist" aria-label="Days of the week">
          {DAYS.map((n, d) => (
            <button key={n} role="tab" aria-selected={day === d} aria-label={`${n}, ${dayCount(d)} of 3 meals planned`} onClick={() => setDay(d)}
              className={`flex flex-1 flex-col items-center gap-1 rounded-2xl border py-2.5 text-xs font-bold transition ${day === d ? 'border-transparent bg-ac text-acink' : 'border-line bg-card text-mut'}`}>
              <span>{n.slice(0, 3)}</span><span className="text-base">{dayDate(ws, d).getDate()}</span>
              <span className={`h-1.5 w-1.5 rounded-full ${dayCount(d) ? (day === d ? 'bg-acink' : 'bg-ac') : 'bg-transparent'}`} />
            </button>
          ))}
        </div>

        <div className="card space-y-2 p-4">
          <div className="flex items-center justify-between text-sm"><span className="font-bold">{planned} of 21 meals planned</span><span className="text-mut">{Math.round((planned / 21) * 100)}%</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-tint"><div className="h-full rounded-full bg-ac" style={{ width: `${(planned / 21) * 100}%` }} /></div>
        </div>

        <h2 className="text-xl">{DAYS[day]}, {dayLabel(ws, day)}</h2>
        <div className="space-y-3">
          {MEALS.map((m) => {
            const it = slot(day, m), r = it && by[it.recipe_id], bad = r && !check(r, prefs).ok
            return (
              <div key={m} className="card flex items-center gap-3 p-4">
                <div className="w-24 shrink-0"><p className="font-bold">{LABEL[m][0]}</p><p className="text-xs text-mut">{LABEL[m][1]}</p></div>
                <div className="min-w-0 flex-1">
                  {r ? (bad ? <span className="font-bold">⚠ {r.name}: contains something you avoid</span> : <Link className="block truncate font-bold" to={`/recipes/${r.slug}`}>{r.name}</Link>) : <span className="text-mut">Walang plano</span>}
                  {r && !bad && <p className="text-xs text-mut">{r.prep_minutes + r.cook_minutes} min, {r.calories} kcal</p>}
                </div>
                {r ? <button className="chip" onClick={() => { setPicker({ d: day, m }); setQ('') }}>Change</button>
                  : <button className="grid h-11 w-11 place-items-center rounded-full bg-ac text-acink" aria-label={`Add ${LABEL[m][1]}`} onClick={() => { setPicker({ d: day, m }); setQ('') }}><Icon name="plus" /></button>}
              </div>
            )
          })}
        </div>

        <div className="flex flex-wrap gap-2">
          <button className="btn btn-ac" disabled={busy} onClick={fill}>Fill empty meals</button>
          <button className="btn" disabled={busy} onClick={copyLast}>Copy last week</button>
          <button className="btn" disabled={busy || !plan.items.length} onClick={wipe}>Clear week</button>
        </div>
        <p className="text-xs text-mut">Only recipes that are safe for your allergies and diet are used. Breakfast has few recipes for now, so some repeat.</p>
      </>}

      {view === 'groc' && <>
        {!grocery.length && <p className="text-mut">Wala pang laman. Plan some meals first.</p>}
        <h2 className="text-xl">To buy</h2>
        <ul className="space-y-2">{grocery.filter((g) => !g.staple).map((g) => <Row key={g.k} g={g} />)}</ul>
        {grocery.some((g) => g.staple) && <><h2 className="text-xl">Basics: check your kitchen</h2><ul className="space-y-2">{grocery.filter((g) => g.staple).map((g) => <Row key={g.k} g={g} />)}</ul></>}
        <p className="text-xs text-mut">Amounts use each recipe&apos;s original servings. Checkmarks are saved on this device only.</p>
      </>}

      {picker && (
        <div role="dialog" aria-modal="true" aria-label="Pick a recipe" className="fixed inset-0 z-30 flex items-end bg-black/60 md:items-center md:justify-center" onClick={() => setPicker(null)}>
          <div className="max-h-[80vh] w-full space-y-3 overflow-auto rounded-t-3xl bg-bg p-5 md:max-w-lg md:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl">{DAYS[picker.d]}, {LABEL[picker.m][1]}</h2>
            <input className="field" type="search" placeholder="Search ulam" aria-label="Search recipes" value={q} onChange={(e) => setQ(e.target.value)} />
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-ac" onClick={() => { const c = options.filter((r) => r.meal_types.includes(picker.m)); if (c.length) assign(picker.d, picker.m, c[Math.floor(Math.random() * c.length)].id) }}>Surprise me!</button>
              {slot(picker.d, picker.m) && <button className="btn" onClick={() => remove(slot(picker.d, picker.m))}>Remove</button>}
              <button className="btn" onClick={() => setPicker(null)}>Close</button>
            </div>
            <ul className="space-y-2">
              {options.map((r) => <li key={r.id}><button className="card flex w-full items-center justify-between p-3 text-left" onClick={() => assign(picker.d, picker.m, r.id)}><span className="font-bold">{r.name}</span><span className="text-xs text-mut">{r.meal_types.includes(picker.m) ? `${r.calories} kcal` : 'not usually for this meal'}</span></button></li>)}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
