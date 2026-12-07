import { useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Mail } from 'lucide-react'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { FormAlert, FormField, SubmitButton, TextInput } from '@/components/auth/FormControls'
import { useAuth } from '@/context/AuthContext'
import { validateEmail } from '@/auth'

export default function ForgotPassword() {
  const { requestPasswordReset } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState(location.state?.email ?? '')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const inputRef = useRef(null)

  const submit = async (e) => {
    e.preventDefault()
    const v = validateEmail(email)
    if (v) {
      setError(v)
      return inputRef.current?.focus()
    }
    setLoading(true)
    const { data, error: err } = await requestPasswordReset(email)
    setLoading(false)
    if (err) {
      setError(err.message)
      return inputRef.current?.focus()
    }
    // The code travels in router state (not the URL), standing in for an email inbox.
    navigate('/reset-password', { state: { email: data.email, code: data.code, expiresAt: data.expiresAt } })
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter the email you signed up with and we’ll give you a code to reset it."
      footer={
        <Link to="/login" className="inline-flex items-center gap-1.5 font-semibold text-brand-600 hover:underline dark:text-brand-400">
          <ArrowLeft className="h-4 w-4" /> Back to sign in
        </Link>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <FormAlert type="info">
          <span className="font-semibold">Demo mode:</span> there’s no email server, so your reset code is shown on the next screen instead of being emailed.
        </FormAlert>
        <FormField id="email" label="Email" error={error}>
          <TextInput
            ref={inputRef}
            id="email"
            type="email"
            icon={Mail}
            autoComplete="email"
            autoFocus
            placeholder="you@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              setError('')
            }}
            error={error}
          />
        </FormField>
        <SubmitButton loading={loading}>{loading ? 'Sending code…' : 'Send reset code'}</SubmitButton>
      </form>
    </AuthLayout>
  )
}
