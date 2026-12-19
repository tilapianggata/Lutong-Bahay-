import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)
const EMPTY = { allergies: [], other: [], diet: 'none', dietNote: '' }

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [ready, setReady] = useState(false)
  const [profile, setProfile] = useState(null)
  const [prefs, setPrefs] = useState(EMPTY)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(async (s) => {
    if (!s) { setProfile(null); setPrefs(EMPTY); return }
    const uid = s.user.id
    const [p, a, d] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', uid).single(),
      supabase.from('user_allergies').select('allergen, note').eq('user_id', uid),
      supabase.from('dietary_preferences').select('preference, note').eq('user_id', uid),
    ])
    const err = p.error || a.error || d.error
    if (err) throw err // fail closed: without allergy data the app must not show recipes
    setProfile(p.data)
    setPrefs({
      allergies: a.data.filter((x) => x.allergen !== 'other').map((x) => x.allergen),
      other: a.data.filter((x) => x.allergen === 'other').map((x) => x.note || ''),
      diet: d.data[0]?.preference || 'none',
      dietNote: d.data[0]?.note || '',
    })
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true) })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!ready) return
    setLoading(true); setError(null)
    load(session).catch((e) => setError(e.message)).finally(() => setLoading(false))
  }, [ready, session?.user?.id, load])

  const refresh = () => load(session)
  return <Ctx.Provider value={{ session, profile, prefs, loading, error, refresh }}>{children}</Ctx.Provider>
}
