import { useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Mail, User } from 'lucide-react'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { FormAlert, FormField, PasswordInput, PasswordStrength, SubmitButton, TextInput } from '@/components/auth/FormControls'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { validateConfirm, validateEmail, validateName, validateNewPassword } from '@/auth'

const FIELDS = ['name', 'email', 'password', 'confirm']

export default function Signup() {
  const { signUp } = useAuth()
  const { toast } = useToast()
  const location = useLocation()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const refs = { name: useRef(null), email: useRef(null), password: useRef(null), confirm: useRef(null) }

  const validate = (f) => ({
    name: validateName(f.name),
    email: validateEmail(f.email),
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
    const { data, error } = await signUp({ name: form.name, email: form.email, password: form.password })
    setLoading(false)
    if (error) {
      if (error.field) {
        setErrors((x) => ({ ...x, [error.field]: error.message }))
        refs[error.field]?.current?.focus()
      } else setFormError(error.message)
      return
    }
    toast(`Welcome to DayFlow, ${data.user.name.split(' ')[0]}!`, 'success', { description: 'Your account is ready on this device.' })
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Your tasks, journal and moods — kept separate for every person on this device."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" state={location.state} className="font-semibold text-brand-600 hover:underline dark:text-brand-400">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        {formError && <FormAlert>{formError}</FormAlert>}

        <FormField id="name" label="Full name" error={errors.name}>
          <TextInput ref={refs.name} id="name" icon={User} autoComplete="name" autoFocus placeholder="Alex Morgan" value={form.name} onChange={(e) => update({ name: e.target.value })} error={errors.name} />
        </FormField>

        <FormField id="email" label="Email" error={errors.email}>
          <TextInput ref={refs.email} id="email" type="email" icon={Mail} autoComplete="email" placeholder="you@example.com" value={form.email} onChange={(e) => update({ email: e.target.value })} error={errors.email} />
        </FormField>

        <FormField id="password" label="Password" error={errors.password}>
          <PasswordInput ref={refs.password} id="password" autoComplete="new-password" placeholder="Create a password" value={form.password} onChange={(e) => update({ password: e.target.value })} error={errors.password} />
          <PasswordStrength password={form.password} />
        </FormField>

        <FormField id="confirm" label="Confirm password" error={errors.confirm}>
          <PasswordInput ref={refs.confirm} id="confirm" autoComplete="new-password" placeholder="Type it again" value={form.confirm} onChange={(e) => update({ confirm: e.target.value })} error={errors.confirm} />
        </FormField>

        <SubmitButton loading={loading}>{loading ? 'Creating account…' : 'Create account'}</SubmitButton>
        <p className="muted text-center text-xs">Your account lives only in this browser. Nothing is sent to a server.</p>
      </form>
    </AuthLayout>
  )
}
