import { useRef, useState } from 'react'
import { supabase } from '../lib/supabase'

// Shrinks the photo on the phone first (max 1200px, JPEG) so uploads are fast and storage stays small.
async function shrink(file, max = 1200) {
  const bmp = await createImageBitmap(file)
  const s = Math.min(1, max / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * s)
  c.height = Math.round(bmp.height * s)
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height)
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('Could not read that image'))), 'image/jpeg', 0.82))
}

export default function PhotoUpload({ recipe, onDone }) {
  const input = useRef(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  async function pick(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) return setMsg('Pick an image file.')
    setBusy(true); setMsg('')
    try {
      const blob = await shrink(file)
      const path = `${recipe.slug}-${Date.now()}.jpg`
      const up = await supabase.storage.from('recipe-images').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' })
      if (up.error) throw up.error
      const { data } = supabase.storage.from('recipe-images').getPublicUrl(path)
      const upd = await supabase.from('recipes').update({ image_url: data.publicUrl }).eq('id', recipe.id).select('id')
      if (upd.error) throw upd.error
      if (!upd.data.length) throw new Error('Only admins can change photos')
      onDone(data.publicUrl)
      setMsg('Photo saved!')
    } catch (err) { setMsg(`Hindi na-upload: ${err.message}`) }
    setBusy(false)
  }

  return (
    <div className="space-y-2">
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={pick} />
      <button className="btn" disabled={busy} onClick={() => input.current.click()}>{busy ? 'Uploading...' : recipe.image_url ? 'Change photo' : 'Add photo'}</button>
      {msg && <p role="status" className="text-sm">{msg}</p>}
    </div>
  )
}
