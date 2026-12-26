import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { Field } from '../components/ui'
import { isValidEmail } from '../utils/format'

export default function Auth({ mode }: { mode: 'login' | 'register' }) {
  const { isAuthenticated, login, register, notice, clearNotice } = useAuth()
  const nav = useNavigate()
  const location = useLocation()
  const registeredEmail = (location.state as { registeredEmail?: string } | null)?.registeredEmail

  const [email, setEmail] = useState(registeredEmail ?? '')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({})
  const [busy, setBusy] = useState(false)
  const isLogin = mode === 'login'

  if (isAuthenticated) return <Navigate to="/dashboard" replace />

  const validate = () => {
    const errs: { email?: string; password?: string } = {}
    if (!email.trim() || !isValidEmail(email)) {
      errs.email = 'Please enter a valid email address.'
    }
    if (!password) {
      errs.password = 'Password is required.'
    } else if (!isLogin && password.length < 8) {
      errs.password = 'Password must be at least 8 characters.'
    }
    setFieldErrors(errs)
    return Object.keys(errs).length === 0
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!validate()) return

    setBusy(true)
    try {
      if (isLogin) {
        await login(email, password)
        nav('/dashboard')
      } else {
        await register(email, password)
        clearNotice()
        nav('/login', { state: { registeredEmail: email.trim() }, replace: true })
        setBusy(false)
      }
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f6f8fb] lg:grid lg:grid-cols-12">
      {/* Left Brand Panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-navy-950 p-10 text-white lg:col-span-5 lg:flex xl:p-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-gain/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-emerald-500/10 blur-3xl"
        />

        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gain text-white shadow-lg shadow-gain/30">
            <Wallet className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="font-display text-lg font-bold tracking-tight">FinLedger</p>
            <p className="text-xs text-slate-400">Personal Finance Workspace</p>
          </div>
        </div>

        <div className="relative space-y-6">
          <h2 className="font-display text-3xl font-bold leading-tight tracking-tight xl:text-4xl">
            Clearer cash flow, smarter budgets, calmer money decisions.
          </h2>
          <p className="max-w-md text-sm leading-relaxed text-slate-300">
            Track every income and expense stream, monitor monthly category budgets,
            plan savings goals, and understand your real savings rate — powered by your
            private FastAPI ledger.
          </p>

          <ul className="space-y-3 pt-2 text-sm text-slate-200">
            <li className="flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gain/20 text-emerald-300">
                <TrendingUp className="h-4 w-4" aria-hidden="true" />
              </span>
              Real-time monthly income vs. expense analytics
            </li>
            <li className="flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gain/20 text-emerald-300">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </span>
              JWT-authenticated with strict per-user data isolation
            </li>
          </ul>
        </div>

        <p className="relative text-xs text-slate-500">
          Built with FastAPI · SQLAlchemy · React · TypeScript · Tailwind CSS
        </p>
      </aside>

      {/* Right Auth Form Panel */}
      <div className="flex min-h-screen flex-col items-center justify-center p-5 sm:p-8 lg:col-span-7">
        {/* Mobile Brand Header */}
        <div className="mb-8 flex items-center gap-2.5 lg:hidden">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gain text-white shadow-sm">
            <Wallet className="h-5 w-5" aria-hidden="true" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-ink">
            FinLedger
          </span>
        </div>

        <div className="w-full max-w-md animate-fade-in">
          <div className="card-surface p-7 sm:p-9">
            <div className="mb-6">
              <h1 className="text-2xl font-bold tracking-tight text-ink">
                {isLogin ? 'Welcome back' : 'Create your account'}
              </h1>
              <p className="mt-1.5 text-sm text-slate-500">
                {isLogin
                  ? 'Sign in to access your financial dashboard.'
                  : 'Start tracking your spending, budgets, and goals.'}
              </p>
            </div>

            {isLogin && registeredEmail && !error && (
              <div
                role="status"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-gain/25 bg-gain-soft p-3.5 text-sm text-gain-dark"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>Account created successfully. Sign in to continue.</p>
              </div>
            )}

            {isLogin && notice && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>{notice}</p>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-loss/25 bg-loss-soft p-3.5 text-sm text-loss"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>{error}</p>
              </div>
            )}

            <form onSubmit={submit} className="space-y-4" noValidate>
              <Field label="Email address" error={fieldErrors.email}>
                <input
                  id="auth-email"
                  className="input"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }))
                  }}
                />
              </Field>

              <Field
                label="Password"
                error={fieldErrors.password}
                hint={!isLogin ? 'Minimum 8 characters.' : undefined}
              >
                <div className="relative">
                  <input
                    id="auth-password"
                    className="input pr-11"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={isLogin ? undefined : 8}
                    maxLength={isLogin ? undefined : 128}
                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                    placeholder={isLogin ? 'Enter your password' : 'Create a strong password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value)
                      if (fieldErrors.password)
                        setFieldErrors((p) => ({ ...p, password: undefined }))
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-ink"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </Field>

              <button
                type="submit"
                className="btn-primary mt-2 min-h-[44px] w-full text-[15px]"
                disabled={busy}
              >
                {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {busy
                  ? isLogin
                    ? 'Signing in…'
                    : 'Creating account…'
                  : isLogin
                    ? 'Sign in'
                    : 'Create account'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500">
              {isLogin ? (
                <>
                  Don&apos;t have an account?{' '}
                  <Link
                    className="font-semibold text-gain hover:text-gain-dark hover:underline"
                    to="/register"
                  >
                    Create one
                  </Link>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <Link
                    className="font-semibold text-gain hover:text-gain-dark hover:underline"
                    to="/login"
                  >
                    Sign in
                  </Link>
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
