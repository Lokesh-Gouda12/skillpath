import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, Loader2, Zap } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { ErrorBox } from '../components/ui'
import AuthShell from './AuthForm'

export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [demoBusy, setDemoBusy] = useState(false)

  if (user) return <Navigate to="/dashboard" replace />

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await login(email.trim(), password)
      navigate('/dashboard')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const demoLogin = async () => {
    setError('')
    setDemoBusy(true)
    try {
      await login('demo@skillpath.com', 'Demo@12345')
      navigate('/dashboard')
    } catch (err) {
      setError(err.message)
    } finally {
      setDemoBusy(false)
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to access your dashboard, skill tests, and roadmap."
      footer={<>New here? <Link to="/register" className="font-semibold text-violet-400 hover:text-violet-300">Create a free account</Link></>}
    >
      <div className="mb-6 rounded-2xl border border-violet-500/30 bg-violet-500/10 p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-violet-300">Instant Preview</div>
            <div className="text-xs text-slate-300">Explore with a pre-loaded student profile &amp; verified skills.</div>
          </div>
          <button
            type="button"
            onClick={demoLogin}
            disabled={demoBusy || busy}
            className="btn-primary shrink-0 !px-3.5 !py-2 text-xs"
          >
            {demoBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5 text-amber-300" />}
            Try Demo
          </button>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-4">
        <ErrorBox message={error} />
        <div>
          <label className="label">Email</label>
          <input
            className="input"
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <label className="label">Password</label>
          <div className="relative">
            <input
              className="input !pr-10"
              type={showPw ? 'text' : 'password'}
              required
              placeholder="Your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShowPw(!showPw)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-white"
              aria-label={showPw ? 'Hide password' : 'Show password'}
            >
              {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <button className="btn-primary w-full" disabled={busy || demoBusy}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Log in
        </button>
      </form>
    </AuthShell>
  )
}
