import { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'

// Must match the function's slug in Supabase > Edge Functions, not its display name.
const FUNCTION_SLUG = 'swift-handler'
const STARTERS = ['Paano ko malalaman na luto na?', 'Walang suka. Ano pwede?', 'Ang alat! Paano ayusin?', 'Explain this step simply']

// Simple safety net: warns if a reply mentions something related to the user's declared allergies.
// It is a keyword check, not a guarantee. The prompt also tells the AI to avoid them.
const WORDS = {
  peanuts: ['peanut', 'mani', 'groundnut'],
  tree_nuts: ['almond', 'cashew', 'walnut', 'pecan', 'pistachio', 'hazelnut', 'pili'],
  seafood: ['fish', 'isda', 'patis', 'tuna', 'bangus', 'tilapia', 'anchov'],
  shellfish: ['shrimp', 'hipon', 'crab', 'alimango', 'alamang', 'bagoong', 'oyster', 'talaba', 'tahong', 'pusit', 'squid'],
  eggs: ['egg', 'itlog', 'mayo'],
  dairy: ['milk', 'gatas', 'cheese', 'keso', 'butter', 'cream', 'yogurt', 'margarine'],
  soy: ['soy', 'toyo', 'tofu', 'tokwa'],
  wheat: ['wheat', 'flour', 'harina', 'bread', 'noodle', 'pasta', 'pancit', 'toyo'],
}
function warnings(text, prefs) {
  const t = text.toLowerCase()
  const hits = prefs.allergies.filter((a) => (WORDS[a] || []).some((w) => t.includes(w))).map((a) => a.replace('_', ' '))
  prefs.other.forEach((o) => { if (o.trim() && t.includes(o.toLowerCase().trim())) hits.push(o) })
  return hits
}

export default function ChatPanel({ recipe, prefs, experience, onClose }) {
  const [msgs, setMsgs] = useState([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const end = useRef(null)
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, busy])

  async function send(q) {
    const message = q.trim()
    if (!message || busy) return
    const history = msgs.slice(-6)
    setMsgs((m) => [...m, { role: 'user', text: message }])
    setText(''); setErr(''); setBusy(true)
    try {
      const { data, error } = await supabase.functions.invoke(FUNCTION_SLUG, {
        body: { mode: 'chat', message, history, recipe, profile: { allergies: prefs.allergies, other: prefs.other, diet: prefs.diet, experience } },
      })
      if (error) throw new Error('Could not reach Kuya Chef. Is the function updated and deployed?')
      if (data?.error) throw new Error(data.error)
      setMsgs((m) => [...m, { role: 'model', text: data.reply }])
    } catch (x) { setErr(x.message) }
    setBusy(false)
  }

  return (
    <div role="dialog" aria-modal="true" aria-label="Ask Kuya Chef" className="fixed inset-0 z-30 flex items-end bg-black/60 md:items-center md:justify-center" onClick={onClose}>
      <div className="flex max-h-[85vh] w-full flex-col rounded-t-3xl bg-bg md:max-w-lg md:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-4">
          <h2 className="text-xl">Kuya Chef</h2>
          <button className="btn" onClick={onClose}>Close</button>
        </div>
        <div className="flex-1 space-y-3 overflow-auto px-4">
          {!msgs.length && <>
            <p className="text-mut">Tanong ka lang habang nagluluto. Wag mahiya, hindi ako nanghuhusga.</p>
            <div className="flex flex-wrap gap-2">{STARTERS.map((s) => <button key={s} className="chip" onClick={() => send(s)}>{s}</button>)}</div>
          </>}
          {msgs.map((m, i) => {
            const hits = m.role === 'model' ? warnings(m.text, prefs) : []
            return (
              <div key={i} className={m.role === 'user' ? 'ml-auto max-w-[85%] rounded-2xl bg-ac px-4 py-2 text-acink' : 'card mr-auto max-w-[85%] whitespace-pre-wrap px-4 py-2'}>
                {m.text}
                {hits.length > 0 && <p role="alert" className="mt-2 text-sm font-bold">⚠ This reply mentions something related to {hits.join(', ')}, which you avoid. Do not use it unless you have checked.</p>}
              </div>
            )
          })}
          {busy && <p className="text-mut">Nag-iisip si Kuya...</p>}
          {err && <p role="alert" className="text-sm">{err}</p>}
          <div ref={end} />
        </div>
        <form className="space-y-2 p-4" onSubmit={(e) => { e.preventDefault(); send(text) }}>
          <div className="flex gap-2">
            <input className="field" value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder="Ask about this recipe" aria-label="Your question" />
            <button className="btn btn-ac" disabled={busy || !text.trim()}>Send</button>
          </div>
          <p className="text-xs text-mut">AI can be wrong. Check allergens yourself. Messages go to Google&apos;s free AI service.</p>
        </form>
      </div>
    </div>
  )
}
