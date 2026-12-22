import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { loadRecipes, logCooked } from '../lib/api'
import { check } from '../lib/recommend'
import { fmtQty, scaleIngredients, servingsFor } from '../lib/scale'
import ChatPanel from '../components/ChatPanel'
import { AI_ENABLED } from '../lib/flags'

// Finds durations like "25 minutes", "40 to 50 minutes" or "1 hour" in a step (uses the longer number).
function durations(text) {
  const out = []
  const re = /(\d+(?:\.\d+)?)(?:\s*(?:to|-|–)\s*(\d+(?:\.\d+)?))?\s*(hours?|hrs?|minutes?|mins?)/gi
  let m
  while ((m = re.exec(text))) {
    const n = Number(m[2] ?? m[1])
    out.push({ secs: Math.round(n * (m[3].toLowerCase().startsWith('h') ? 3600 : 60)), label: m[0].trim() })
  }
  return out
}
const clock = (s) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60
  return `${h ? `${h}:` : ''}${String(m).padStart(h ? 2 : 1, '0')}:${String(x).padStart(2, '0')}`
}

export default function CookMode() {
  const { slug } = useParams()
  const [sp] = useSearchParams()
  const f = Number(sp.get('f')) || 1
  const { session, prefs, profile } = useAuth()
  const [r, setR] = useState(undefined)
  const [err, setErr] = useState('')
  const [step, setStep] = useState(-1) // -1 = prepare, 0..n-1 = steps, n = done
  const [have, setHave] = useState(new Set())
  const [timers, setTimers] = useState([])
  const [now, setNow] = useState(Date.now())
  const [chat, setChat] = useState(false)
  const [stars, setStars] = useState(0)
  const [msg, setMsg] = useState('')
  const audio = useRef(null)

  useEffect(() => { loadRecipes().then((all) => setR(all.find((x) => x.slug === slug) || null)).catch((e) => setErr(e.message)) }, [slug])
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [])
  useEffect(() => () => { try { window.speechSynthesis?.cancel() } catch { /* ignore */ } }, [])

  // Keep the screen awake while cooking (if the phone allows it)
  const started = step >= 0
  useEffect(() => {
    if (!started) return undefined
    let lock
    navigator.wakeLock?.request('screen').then((l) => { lock = l }).catch(() => {})
    return () => { lock?.release?.().catch(() => {}) }
  }, [started])

  function unlockAudio() {
    try {
      audio.current = audio.current || new (window.AudioContext || window.webkitAudioContext)()
      audio.current.resume?.()
    } catch { /* ignore */ }
  }
  function ring() {
    try { navigator.vibrate?.([400, 150, 400, 150, 400]) } catch { /* ignore */ }
    try {
      const ctx = audio.current
      if (!ctx) return
      ;[0, 0.5, 1].forEach((d) => {
        const o = ctx.createOscillator(), g = ctx.createGain()
        o.connect(g); g.connect(ctx.destination)
        o.frequency.value = 880
        g.gain.setValueAtTime(0.2, ctx.currentTime + d)
        g.gain.setValueAtTime(0, ctx.currentTime + d + 0.3)
        o.start(ctx.currentTime + d); o.stop(ctx.currentTime + d + 0.35)
      })
    } catch { /* ignore */ }
  }
  useEffect(() => {
    const fresh = timers.filter((t) => !t.done && t.end <= now)
    if (!fresh.length) return
    ring()
    setTimers((ts) => ts.map((t) => (fresh.some((x) => x.id === t.id) ? { ...t, done: true } : t)))
  }, [now]) // eslint-disable-line

  if (err) return <p role="alert">Hindi ma-load: {err}</p>
  if (r === undefined) return <p className="text-mut">Loading...</p>
  if (r === null) return <div className="space-y-3"><p>Wala kaming nakitang ganyang recipe.</p><Link className="btn" to="/recipes">Back to recipes</Link></div>
  const safety = check(r, prefs)
  if (!safety.ok) return <div className="card space-y-3 p-6" role="alert"><h1 className="text-2xl">Hindi ito para sa iyo</h1><p>{safety.reasons.join('; ')}.</p><Link className="btn" to="/recipes">Back to recipes</Link></div>

  const n = r.steps.length
  const servings = servingsFor(r, f)
  const scaled = scaleIngredients(r, f)
  const cur = step >= 0 && step < n ? r.steps[step] : null
  const addTimer = (label, secs) => { unlockAudio(); setTimers((ts) => [...ts, { id: `${Date.now()}${Math.random()}`, label, end: Date.now() + secs * 1000, done: false }]) }
  const dismiss = (id) => setTimers((ts) => ts.filter((t) => t.id !== id))
  const speak = (t) => { try { const w = window.speechSynthesis; w.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'en-PH'; w.speak(u) } catch { /* ignore */ } }
  async function finish() {
    try { await logCooked(session.user.id, r.id, servings, stars || null); setMsg('Naka-save na sa cooking history mo!') } catch (e) { setMsg(`Hindi na-save: ${e.message}`) }
  }
  const chatRecipe = { name: r.name, servings, ings: scaled.map((i) => `${fmtQty(i.qty, i.unit)} ${i.unit} ${i.name}`), steps: r.steps.map((s) => s.body), step: cur ? step + 1 : 0 }

  const TimerList = () => timers.length > 0 && (
    <ul className="space-y-2" aria-label="Timers">
      {timers.map((t) => (
        <li key={t.id} className={`card flex items-center justify-between gap-3 p-3 ${t.done ? 'ring-2 ring-ac' : ''}`} role={t.done ? 'alert' : undefined}>
          <span className="text-sm">{t.label}</span>
          <span className="font-display text-2xl font-extrabold">{t.done ? 'Tapos na!' : clock(Math.max(0, Math.ceil((t.end - now) / 1000)))}</span>
          <button className="chip" onClick={() => dismiss(t.id)}>{t.done ? 'OK' : 'Cancel'}</button>
        </li>
      ))}
    </ul>
  )

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <Link to={`/recipes/${r.slug}`} className="text-sm font-bold text-mut underline">Exit cooking mode</Link>
        {AI_ENABLED && <button className="btn" onClick={() => setChat(true)}>Ask Kuya Chef</button>}
      </div>

      {step === -1 && <>
        <header className="space-y-1"><h1 className="text-3xl">Prepare to cook</h1><p className="text-mut">{r.name}, about {servings} servings. Ihanda muna lahat bago magsindi ng kalan.</p></header>
        <ul className="card divide-y divide-line">
          {scaled.map((i) => (
            <li key={i.id}><label className="flex items-center gap-3 px-5 py-3">
              <input type="checkbox" className="h-5 w-5 accent-[var(--ac)]" checked={have.has(i.id)} onChange={() => setHave((s) => { const x = new Set(s); x.has(i.id) ? x.delete(i.id) : x.add(i.id); return x })} />
              <span className={`flex-1 ${have.has(i.id) ? 'text-mut line-through' : ''}`}>{i.name}{i.optional && <span className="tag ml-2">optional</span>}</span>
              <span className="text-sm text-mut">{fmtQty(i.qty, i.unit)} {i.unit}</span>
            </label></li>
          ))}
        </ul>
        {r.equipment.length > 0 && <p className="text-sm text-mut">Kakailanganin: {r.equipment.join(', ')}</p>}
        <p className="text-sm text-mut">About {r.prep_minutes + r.cook_minutes} minutes in total at the original size. Bigger batches take a little longer.</p>
        <button className="btn btn-ac w-full" onClick={() => { unlockAudio(); setStep(0) }}>Start cooking</button>
      </>}

      {cur && <>
        <div className="space-y-2">
          <p className="text-sm font-bold text-mut">Step {step + 1} of {n}</p>
          <div className="h-2 overflow-hidden rounded-full bg-card ring-1 ring-line"><div className="h-full bg-ac" style={{ width: `${((step + 1) / n) * 100}%` }} /></div>
        </div>
        <p className="font-display text-2xl font-bold leading-snug">{cur.body}</p>
        <div className="flex flex-wrap gap-2">
          {durations(cur.body).map((d, i) => <button key={i} className="btn btn-ac" onClick={() => addTimer(`Step ${step + 1}: ${d.label}`, d.secs)}>Start {clock(d.secs)} timer</button>)}
          {[1, 5, 10].map((m) => <button key={m} className="chip" onClick={() => addTimer(`${m} min timer`, m * 60)}>+{m} min</button>)}
          <button className="chip" onClick={() => speak(cur.body)}>Read aloud</button>
        </div>
        <TimerList />
        <div className="flex gap-2">
          <button className="btn" disabled={step === 0} onClick={() => setStep(step - 1)}>Back</button>
          <button className="btn btn-ac flex-1" onClick={() => setStep(step + 1)}>{step === n - 1 ? 'Tapos na!' : 'Next step'}</button>
        </div>
      </>}

      {step === n && <>
        <header className="space-y-1"><h1 className="text-3xl">Tapos na! Sarap niyan 😋</h1><p className="text-mut">Kumusta ang luto mo?</p></header>
        <TimerList />
        <div className="flex gap-1" role="group" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((s) => <button key={s} className="chip" aria-pressed={stars >= s} aria-label={`${s} star${s > 1 ? 's' : ''}`} onClick={() => setStars(s)}>★</button>)}
        </div>
        <button className="btn btn-ac w-full" onClick={finish}>Log it ({servings} servings)</button>
        {msg && <p role="status" className="text-sm">{msg}</p>}
        <Link to={`/recipes/${r.slug}`} className="btn w-full">Back to recipe</Link>
      </>}

      {chat && <ChatPanel recipe={chatRecipe} prefs={prefs} experience={profile.experience} onClose={() => setChat(false)} />}
    </div>
  )
}
