import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

export default function Auth() {
  const { session } = useAuth()
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  if (session) return <Navigate to="/" replace />

  async function submit(e) {
    e.preventDefault(); setBusy(true); setMsg('')
    const { data, error } = mode === 'login'
      ? await supabase.auth.signInWithPassword({ email, password: pw })
      : await supabase.auth.signUp({ email, password: pw })
    setBusy(false)
    if (error) return setMsg(error.message)
    if (mode === 'signup' && !data.session) setMsg('Check your email to confirm your account, then log in.')
  }

  return (
    <div className="mx-auto grid min-h-screen max-w-md content-center gap-6 p-6">
      <div className="space-y-2">
        <div className="text-5xl" aria-hidden="true">🍲</div>
        <h1 className="text-4xl">Lutong Bahay</h1>
        <p className="text-mut">Wala nang &ldquo;bahala na&rdquo; sa ulam. Sabihin mo lang kung anong meron ka, kami na bahala.</p>
      </div>
      <form onSubmit={submit} className="card space-y-3 p-5">
        <h2 className="text-xl">{mode === 'login' ? 'Log in' : 'Create account'}</h2>
        <label className="block text-sm font-bold">Email<input className="field mt-1 font-normal" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label className="block text-sm font-bold">Password (8+ characters)<input className="field mt-1 font-normal" type="password" required minLength={8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={pw} onChange={(e) => setPw(e.target.value)} /></label>
        <button className="btn btn-ac w-full" disabled={busy}>{busy ? 'Sandali lang...' : mode === 'login' ? 'Log in' : 'Sign up'}</button>
        {msg && <p role="alert" className="text-sm">{msg}</p>}
        <button type="button" className="w-full text-sm font-bold text-mut underline" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMsg('') }}>
          {mode === 'login' ? 'New here? Create an account' : 'Already have an account? Log in'}
        </button>
      </form>
    </div>
  )
}
