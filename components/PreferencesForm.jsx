import { useState } from 'react'
import { ALLERGENS, DIETS, EQUIPMENT, LEVELS } from '../lib/constants'

const toggle = (set, v) => { const n = new Set(set); n.has(v) ? n.delete(v) : n.add(v); return n }

export default function PreferencesForm({ initial, onSave, wizard = false, submitLabel = 'Save' }) {
  const [allergies, setAllergies] = useState(new Set(initial.allergies))
  const [other, setOther] = useState(initial.other.join(', '))
  const [none, setNone] = useState(initial.onboarded && initial.allergies.length === 0 && initial.other.length === 0)
  const [diet, setDiet] = useState(initial.diet)
  const [dietNote, setDietNote] = useState(initial.dietNote)
  const [exp, setExp] = useState(initial.experience)
  const [equip, setEquip] = useState(new Set(initial.equipment))
  const [budget, setBudget] = useState(initial.budget ?? '')
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  const hasAllergy = allergies.size > 0 || other.trim() !== ''
  const sections = [
    { title: 'Allergies muna, bago ang adobo', ok: hasAllergy || none, body: (
      <div className="space-y-3">
        <p className="text-mut">We hide any recipe that contains what you pick. Pick all that apply.</p>
        <div className="flex flex-wrap gap-2">
          {ALLERGENS.map(([k, l]) => <button type="button" key={k} className="chip" aria-pressed={allergies.has(k)} onClick={() => { setAllergies(toggle(allergies, k)); setNone(false) }}>{l}</button>)}
        </div>
        <label className="block text-sm font-bold">Other allergies (separate with commas)
          <input className="field mt-1 font-normal" value={other} onChange={(e) => { setOther(e.target.value); setNone(false) }} placeholder="e.g. mango, sesame" />
        </label>
        <button type="button" className="chip" aria-pressed={none} onClick={() => { setNone(!none); if (!none) { setAllergies(new Set()); setOther('') } }}>I have no known food allergies</button>
        <p className="text-xs text-mut">Free-text allergies are matched against ingredient names only. Always read the ingredient list yourself.</p>
      </div>) },
    { title: 'Anong diet mo?', ok: true, body: (
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">{DIETS.map(([k, l]) => <button type="button" key={k} className="chip" aria-pressed={diet === k} onClick={() => setDiet(k)}>{l}</button>)}</div>
        {diet === 'other' && <input className="field" value={dietNote} onChange={(e) => setDietNote(e.target.value)} placeholder="Tell us about it" />}
      </div>) },
    { title: 'Gaano ka na kagaling magluto?', ok: true, body: (
      <div className="grid gap-2">{LEVELS.map(([k, l, d]) => (
        <button type="button" key={k} aria-pressed={exp === k} onClick={() => setExp(k)} className="chip rounded-2xl text-left"><span className="block">{l}</span><span className="text-xs font-normal opacity-80">{d}</span></button>))}</div>) },
    { title: 'Kagamitan at budget (optional)', ok: true, body: (
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">{EQUIPMENT.map((e) => <button type="button" key={e} className="chip" aria-pressed={equip.has(e)} onClick={() => setEquip(toggle(equip, e))}>{e}</button>)}</div>
        <label className="block text-sm font-bold">Budget per meal in PHP
          <input className="field mt-1 font-normal" type="number" min="0" inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="e.g. 150" />
        </label>
      </div>) },
  ]

  async function save() {
    setBusy(true); setMsg('')
    const list = [...allergies].map((allergen) => ({ allergen }))
    other.split(',').map((s) => s.trim()).filter(Boolean).forEach((note) => list.push({ allergen: 'other', note }))
    try {
      await onSave({ allergies: list, diet, dietNote, experience: exp, equipment: [...equip], budget: budget === '' ? null : Math.max(0, Math.round(+budget)) })
      setMsg('Saved!')
    } catch (e) { setMsg(`Hindi na-save: ${e.message}`) }
    setBusy(false)
  }

  if (!wizard) return (
    <div className="space-y-8">
      {sections.map((s) => <section key={s.title}><h2 className="mb-3 text-xl">{s.title}</h2>{s.body}</section>)}
      <button className="btn btn-ac w-full" disabled={busy || !sections[0].ok} onClick={save}>{busy ? 'Saving...' : submitLabel}</button>
      {msg && <p role="status" className="text-center text-sm">{msg}</p>}
    </div>
  )
  const s = sections[step], last = step === sections.length - 1
  return (
    <div className="space-y-6">
      <p className="text-sm font-bold text-mut">Step {step + 1} of {sections.length}</p>
      <h1 className="text-3xl">{s.title}</h1>
      {s.body}
      <div className="flex gap-2">
        {step > 0 && <button className="btn" onClick={() => setStep(step - 1)}>Back</button>}
        <button className="btn btn-ac flex-1" disabled={busy || !s.ok} onClick={() => (last ? save() : setStep(step + 1))}>{last ? (busy ? 'Saving...' : submitLabel) : 'Next'}</button>
      </div>
      {!s.ok && <p className="text-sm text-mut">Pick your allergies, or confirm you have none, so we can keep you safe.</p>}
      {msg && <p role="status" className="text-sm">{msg}</p>}
    </div>
  )
}
