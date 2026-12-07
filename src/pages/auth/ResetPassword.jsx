import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Inbox, KeyRound, Mail } from 'lucide-react'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { FormAlert, FormField, PasswordInput, PasswordStrength, SubmitButton, TextInput } from '@/components/auth/FormControls'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { validateConfirm, validateEmail, validateNewPassword } from '@/auth'

const FIELDS = ['email', 'code', 'password', 'confirm']

function useCountdown(expiresAt) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!expiresAt) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [expiresAt])
  if (!expiresAt) return null
  const ms = Math.max(0, new Date(expiresAt) - now)
  return `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, '0')}`
}

export default function ResetPassword() {
  const { resetPassword } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const { state } = useLocation()
  const [form, setForm] = useState({ email: state?.email ?? '', code: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const refs = { email: useRef(null), code: useRef(null), password: useRef(null), confirm: useRef(null) }
  const remaining = useCountdown(state?.expiresAt)

  const validate = (f) => ({
    email: validateEmail(f.email),
    code: /^\d{6}$/.test(f.code.trim()) ? null : 'Enter the 6-digit code.',
    password: validateNewPassword(f.password),
    confirm: validateConfirm(f.password, f.confirm),
  })

  const update = (patch) => {
    const next = { ...form, ...patch }
    setForm(next)
    setFormError('')
    if (submitted) setErrors(validate(next))
  }

  const submit = async (e) => {
    e.preventDefault()
    setSubmitted(true)
    const v = validate(form)
    setErrors(v)
    const firstBad = FIELDS.find((k) => v[k])
    if (firstBad) return refs[firstBad].current?.focus()

    setLoading(true)
    const { error } = await resetPassword({ email: form.email, code: form.code, password: form.password })
    setLoading(false)
    if (error) {
      if (error.field) {
        setErrors((x) => ({ ...x, [error.field]: error.message }))
        refs[error.field]?.current?.focus()
      } else setFormError(error.message)
      return
    }
    toast('Password updated', 'success', { description: 'Sign in with your new password.' })
    navigate('/login', { replace: true, state: { email: form.email, notice: 'Your password was reset. Sign in with your new password.' } })
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter the 6-digit code and choose a new password."
      footer={
        <span className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          <Link to="/login" className="inline-flex items-center gap-1.5 font-semibold text-brand-600 hover:underline dark:text-brand-400">
            <ArrowLeft className="h-4 w-4" /> Back to sign in
          </Link>
          <Link to="/forgot-password" state={{ email: form.email }} className="font-semibold text-brand-600 hover:underline dark:text-brand-400">
            Request a new code
          </Link>
        </span>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        {state?.code && (
          <div className="rounded-2xl border border-brand-200 bg-brand-50 p-4 dark:border-brand-500/20 dark:bg-brand-500/10">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-700 dark:text-brand-300">
              <Inbox className="h-4 w-4" /> Demo inbox
            </p>
            <p className="mt-2 text-sm text-slate-700 dark:text-slate-200">
              Your reset code for <span className="font-semibold">{state.email}</span> is
            </p>
            <div className="mt-2 flex items-center justify-between gap-3">
              <span className="font-mono text-3xl font-bold tracking-[0.3em] text-brand-700 dark:text-brand-200" data-testid="demo-reset-code">
                {state.code}
              </span>
              <button
                type="button"
                onClick={() => update({ code: state.code })}
                className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-brand-700 shadow-sm hover:bg-brand-50 dark:bg-ink-850 dark:text-brand-300"
              >
                Use code
              </button>
            </div>
            <p className="muted mt-2 text-xs">{remaining === '0:00' ? 'This code has expired. Request a new one.' : `Expires in ${remaining}. A real app would email this instead.`}</p>
          </div>
        )}
        {formError && <FormAlert>{formError}</FormAlert>}

        <FormField id="email" label="Email" error={errors.email}>
          <TextInput ref={refs.email} id="email" type="email" icon={Mail} autoComplete="email" placeholder="you@example.com" value={form.email} onChange={(e) => update({ email: e.target.value })} error={errors.email} />
        </FormField>

        <FormField id="code" label="Reset code" error={errors.code}>
          <TextInput
            ref={refs.code}
            id="code"
            icon={KeyRound}
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus={!!form.email}
            maxLength={6}
            placeholder="123456"
            value={form.code}
            onChange={(e) => update({ code: e.target.value.replace(/\D/g, '').slice(0, 6) })}
            error={errors.code}
            className="font-mono tracking-[0.25em]"
          />
        </FormField>

        <FormField id="password" label="New password" error={errors.password}>
          <PasswordInput ref={refs.password} id="password" autoComplete="new-password" placeholder="Choose a new password" value={form.password} onChange={(e) => update({ password: e.target.value })} error={errors.password} />
          <PasswordStrength password={form.password} />
        </FormField>

        <FormField id="confirm" label="Confirm new password" error={errors.confirm}>
          <PasswordInput ref={refs.confirm} id="confirm" autoComplete="new-password" placeholder="Type it again" value={form.confirm} onChange={(e) => update({ confirm: e.target.value })} error={errors.confirm} />
        </FormField>

        <SubmitButton loading={loading}>{loading ? 'Updating…' : 'Reset password'}</SubmitButton>
      </form>
    </AuthLayout>
  )
}
