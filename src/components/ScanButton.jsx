import { useRef, useState } from 'react'
import { supabase } from '../lib/supabase'

// Shrinks the photo on the phone and returns it as base64 JPEG (smaller upload, faster scan).
async function toBase64Jpeg(file, max = 1024) {
  const bmp = await createImageBitmap(file)
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * s)
  c.height = Math.round(bmp.height * s)
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
  const blob = await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not read that image'))), 'image/jpeg', 0.8))
  return new Promise((res, rej) => {
    const fr = new FileReader()
    fr.onload = () => res(String(fr.result).split(',')[1])
    fr.onerror = () => rej(new Error('Could not read that image'))
    fr.readAsDataURL(blob)
  })
}

export default function ScanButton({ ings, onAdd }) {
  const input = useRef(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [res, setRes] = useState(null)
  const [sel, setSel] = useState(new Set())

  async function pick(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true); setErr(''); setRes(null)
    try {
      const image = await toBase64Jpeg(file)
      const { data, error } = await supabase.functions.invoke('scan-ingredients', { body: { image, mime: 'image/jpeg', known: ings.map((i) => i.name) } })
      if (error) throw new Error('Could not reach the scanner. Is it deployed?')
      if (data?.error) throw new Error(data.error)
      setRes(data); setSel(new Set(data.matches))
    } catch (x) { setErr(x.message) }
    setBusy(false)
  }
  function confirm() {
    const byName = Object.fromEntries(ings.map((i) => [i.name, i.id]))
    onAdd([...sel].map((n) => byName[n]).filter(Boolean))
    setRes(null)
  }
  const toggle = (n) => setSel((s) => { const x = new Set(s); x.has(n) ? x.delete(n) : x.add(n); return x })

  return (
    <div className="space-y-3">
      <input ref={input} type="file" accept="image/*" capture="environment" className="hidden" onChange={pick} />
      <button className="btn w-full" disabled={busy} onClick={() => input.current.click()}>{busy ? 'Binabasa ang litrato...' : 'Scan ingredients with camera'}</button>
      {err && <p role="alert" className="text-sm">{err}</p>}
      {res && (
        <div className="card space-y-3 p-4" role="group" aria-label="Scan results">
          <h3 className="text-lg">Ito ba &apos;yan?</h3>
          {res.matches.length
            ? <div className="flex flex-wrap gap-2">{res.matches.map((n) => <button key={n} className="chip" aria-pressed={sel.has(n)} onClick={() => toggle(n)}>{n}</button>)}</div>
            : <p className="text-mut">Wala akong nakitang ingredient na nasa listahan namin.</p>}
          {res.others.length > 0 && <p className="text-sm text-mut">Seen but not in our list: {res.others.join(', ')}</p>}
          <p className="text-xs text-mut">Check the list before adding. The AI can be wrong. Photos go to Google&apos;s free AI service, which may use them to improve its products, so keep people and documents out of the shot.</p>
          <div className="flex gap-2">
            <button className="btn btn-ac" disabled={!sel.size} onClick={confirm}>Add selected</button>
            <button className="btn" onClick={() => setRes(null)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  )
}
