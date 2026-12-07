import { useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Mail, Sparkles } from 'lucide-react'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { FormAlert, FormField, PasswordInput, SubmitButton, TextInput } from '@/components/auth/FormControls'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { DEMO_ACCOUNT, validateEmail } from '@/auth'

export default function Login() {
  const { signIn } = useAuth()
  const { toast } = useToast()
  const location = useLocation()
  const [form, setForm] = useState({ email: location.state?.email ?? '', password: '', remember: true })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const refs = { email: useRef(null), password: useRef(null) }
  const notice = location.state?.notice

  const validate = (f) => ({ email: validateEmail(f.email), password: f.password ? null : 'Enter your password.' })

  const update = (patch) => {
    const next = { ...form, ...patch }
    setForm(next)
    setFormError('')
    if (submitted) setErrors(validate(next))
  }

  const submit = async (e, creds = form) => {
    e?.preventDefault()
    setSubmitted(true)
    const v = validate(creds)
    setErrors(v)
    const firstBad = Object.keys(v).find((k) => v[k])
    if (firstBad) return refs[firstBad].current?.focus()

    setLoading(true)
    const { data, error } = await signIn(creds)
    setLoading(false)
    if (error) {
      if (error.field) {
        setErrors((x) => ({ ...x, [error.field]: error.message }))
        refs[error.field]?.current?.focus()
      } else setFormError(error.message)
      return
    }
    toast(`Welcome back, ${data.user.name.split(' ')[0]}!`)
    // The route guard redirects to the page the user originally asked for.
  }

  const signInAsDemo = () => {
    const creds = { email: DEMO_ACCOUNT.email, password: DEMO_ACCOUNT.password, remember: form.remember }
    setForm(creds)
    submit(null, creds)
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to pick up where you left off."
      footer={
        <>
          New to DayFlow?{' '}
          <Link to="/signup" state={location.state} className="font-semibold text-brand-600 hover:underline dark:text-brand-400">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        {notice && <FormAlert type="success">{notice}</FormAlert>}
        {formError && <FormAlert>{formError}</FormAlert>}

        <FormField id="email" label="Email" error={errors.email}>
          <TextInput
            ref={refs.email}
            id="email"
            type="email"
            icon={Mail}
            autoComplete="email"
            autoFocus={!form.email}
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => update({ email: e.target.value })}
            error={errors.email}
          />
        </FormField>

        <FormField
          id="password"
          label="Password"
          error={errors.password}
          action={
            <Link to="/forgot-password" state={{ email: form.email }} className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400">
              Forgot password?
            </Link>
          }
        >
          <PasswordInput
            ref={refs.password}
            id="password"
            autoComplete="current-password"
            autoFocus={!!form.email}
            placeholder="Your password"
            value={form.password}
            onChange={(e) => update({ password: e.target.value })}
            error={errors.password}
          />
        </FormField>

        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-600 dark:text-slate-300">
          <input
            type="checkbox"
            checked={form.remember}
            onChange={(e) => update({ remember: e.target.checked })}
            className="h-4 w-4 rounded accent-[rgb(var(--brand-500))]"
          />
          Keep me signed in on this device
        </label>

        <SubmitButton loading={loading}>{loading ? 'Signing in…' : 'Sign in'}</SubmitButton>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-slate-400">
        <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" /> or <span className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
      </div>

      <div className="rounded-2xl border border-dashed border-brand-300 bg-brand-500/[.04] p-4 dark:border-brand-500/30">
        <div className="flex items-start gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-500/10 text-brand-600 dark:text-brand-400">
            <Sparkles className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Try the demo account</p>
            <p className="muted mt-0.5 text-xs">Pre-filled with sample tasks, journal entries and moods.</p>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-xs">
              <dt className="muted">Email</dt>
              <dd className="font-mono">{DEMO_ACCOUNT.email}</dd>
              <dt className="muted">Password</dt>
              <dd className="font-mono">{DEMO_ACCOUNT.password}</dd>
            </dl>
          </div>
        </div>
        <button
          type="button"
          onClick={signInAsDemo}
          disabled={loading}
          className="mt-3 h-10 w-full rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-white/10 dark:bg-ink-850 dark:text-slate-200 dark:hover:bg-ink-800"
        >
          Sign in as demo user
        </button>
      </div>
    </AuthLayout>
  )
}
