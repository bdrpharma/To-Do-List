import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { KeyRound, LogOut, Mail, ShieldAlert, Trash2, UserRound } from 'lucide-react'
import { Button, Card, CardHeader, Modal } from '@/components/ui'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { useSignOut } from '@/hooks/useSignOut'
import { validateConfirm, validateEmail, validateName, validateNewPassword } from '@/auth'
import { FormAlert, FormField, PasswordInput, PasswordStrength, TextInput } from './FormControls'
import { UserAvatar } from './UserAvatar'

const fmtDate = (iso, opts) => (iso ? new Date(iso).toLocaleString(undefined, opts) : '—')

/** Small form helper: values, field errors, busy flag, and server-error mapping. */
function useForm(initial) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const set = (patch) => {
    setValues((v) => ({ ...v, ...patch }))
    setErrors({})
  }
  const run = async (validate, action) => {
    const v = validate(values)
    if (Object.values(v).some(Boolean)) return setErrors(v), false
    setBusy(true)
    const { error } = await action(values)
    setBusy(false)
    if (error) return setErrors({ [error.field ?? 'form']: error.message }), false
    return true
  }
  return { values, set, setValues, errors, busy, run }
}

export function AccountSettings() {
  const { user, updateProfile, updateEmail, changePassword, deleteAccount } = useAuth()
  const { toast } = useToast()
  const signOut = useSignOut()
  const { hash } = useLocation()

  const nameForm = useForm({ name: user.name })
  const emailForm = useForm({ email: '', password: '' })
  const pwForm = useForm({ currentPassword: '', newPassword: '', confirm: '' })
  const delForm = useForm({ password: '' })
  const [deleteOpen, setDeleteOpen] = useState(false)

  useEffect(() => {
    if (hash === '#account') document.getElementById('account')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [hash])

  const saveName = async (e) => {
    e.preventDefault()
    if (await nameForm.run((v) => ({ name: validateName(v.name) }), updateProfile)) toast('Name updated')
  }

  const saveEmail = async (e) => {
    e.preventDefault()
    const ok = await emailForm.run((v) => ({ email: validateEmail(v.email), password: v.password ? null : 'Enter your password to confirm.' }), updateEmail)
    if (ok) {
      emailForm.setValues({ email: '', password: '' })
      toast('Email updated', 'success', { description: 'Use your new email next time you sign in.' })
    }
  }

  const savePassword = async (e) => {
    e.preventDefault()
    const ok = await pwForm.run(
      (v) => ({
        currentPassword: v.currentPassword ? null : 'Enter your current password.',
        newPassword: validateNewPassword(v.newPassword),
        confirm: validateConfirm(v.newPassword, v.confirm),
      }),
      changePassword,
    )
    if (ok) {
      pwForm.setValues({ currentPassword: '', newPassword: '', confirm: '' })
      toast('Password changed', 'success', { description: 'Other signed-in sessions have been signed out.' })
    }
  }

  const confirmDelete = async (e) => {
    e?.preventDefault()
    const ok = await delForm.run((v) => ({ password: v.password ? null : 'Enter your password to confirm.' }), deleteAccount)
    if (ok) toast('Account deleted', 'info', { description: 'All of its data was removed from this device.' })
  }

  return (
    <Card className="scroll-mt-24" id="account">
      <CardHeader icon={UserRound} title="Account" subtitle="Your profile and sign-in details on this device" />

      {/* Profile summary */}
      <div className="m-5 flex flex-col gap-4 rounded-2xl bg-slate-50 p-4 dark:bg-white/[.03] sm:flex-row sm:items-center">
        <UserAvatar user={user} size={56} />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-lg font-semibold">
            {user.name}
            {user.isDemo && <span className="rounded-md bg-brand-500/10 px-2 py-0.5 text-xs font-semibold text-brand-600 dark:text-brand-400">Demo account</span>}
          </p>
          <p className="muted truncate text-sm">{user.email}</p>
          <p className="mt-1 text-xs text-slate-400">
            Member since {fmtDate(user.createdAt, { month: 'long', day: 'numeric', year: 'numeric' })} · Last sign-in{' '}
            {fmtDate(user.lastSignInAt, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
          </p>
        </div>
        <Button variant="secondary" icon={LogOut} onClick={signOut}>
          Sign out
        </Button>
      </div>

      <div className="divide-y divide-slate-100 px-5 dark:divide-white/5">
        {/* Name */}
        <form onSubmit={saveName} noValidate className="grid gap-3 py-5 sm:grid-cols-[200px_1fr]">
          <div>
            <p className="text-sm font-medium">Display name</p>
            <p className="muted text-xs">Shown in greetings and your profile.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
            <div className="flex-1">
              <FormField id="acct-name" label="" error={nameForm.errors.name || nameForm.errors.form}>
                <TextInput id="acct-name" value={nameForm.values.name} onChange={(e) => nameForm.set({ name: e.target.value })} error={nameForm.errors.name} aria-label="Display name" />
              </FormField>
            </div>
            <Button type="submit" variant="secondary" className="h-11" disabled={nameForm.busy || nameForm.values.name.trim() === user.name}>
              Save
            </Button>
          </div>
        </form>

        {/* Email */}
        <form onSubmit={saveEmail} noValidate className="grid gap-3 py-5 sm:grid-cols-[200px_1fr]">
          <div>
            <p className="text-sm font-medium">Email</p>
            <p className="muted text-xs">Used to sign in. Requires your password.</p>
          </div>
          <div className="space-y-3">
            {emailForm.errors.form && <FormAlert>{emailForm.errors.form}</FormAlert>}
            <FormField id="acct-email" label="New email" error={emailForm.errors.email}>
              <TextInput id="acct-email" type="email" icon={Mail} autoComplete="email" placeholder={user.email} value={emailForm.values.email} onChange={(e) => emailForm.set({ email: e.target.value })} error={emailForm.errors.email} />
            </FormField>
            <FormField id="acct-email-pw" label="Current password" error={emailForm.errors.password}>
              <PasswordInput id="acct-email-pw" autoComplete="current-password" value={emailForm.values.password} onChange={(e) => emailForm.set({ password: e.target.value })} error={emailForm.errors.password} />
            </FormField>
            <Button type="submit" variant="secondary" disabled={emailForm.busy || !emailForm.values.email}>
              {emailForm.busy ? 'Saving…' : 'Update email'}
            </Button>
          </div>
        </form>

        {/* Password */}
        <form onSubmit={savePassword} noValidate className="grid gap-3 py-5 sm:grid-cols-[200px_1fr]">
          <div>
            <p className="text-sm font-medium">Password</p>
            <p className="muted text-xs">Changing it signs out your other sessions.</p>
          </div>
          <div className="space-y-3">
            {pwForm.errors.form && <FormAlert>{pwForm.errors.form}</FormAlert>}
            <FormField id="acct-cur" label="Current password" error={pwForm.errors.currentPassword}>
              <PasswordInput id="acct-cur" autoComplete="current-password" value={pwForm.values.currentPassword} onChange={(e) => pwForm.set({ currentPassword: e.target.value })} error={pwForm.errors.currentPassword} />
            </FormField>
            <FormField id="acct-new" label="New password" error={pwForm.errors.newPassword}>
              <PasswordInput id="acct-new" autoComplete="new-password" value={pwForm.values.newPassword} onChange={(e) => pwForm.set({ newPassword: e.target.value })} error={pwForm.errors.newPassword} />
              <PasswordStrength password={pwForm.values.newPassword} />
            </FormField>
            <FormField id="acct-confirm" label="Confirm new password" error={pwForm.errors.confirm}>
              <PasswordInput id="acct-confirm" autoComplete="new-password" value={pwForm.values.confirm} onChange={(e) => pwForm.set({ confirm: e.target.value })} error={pwForm.errors.confirm} />
            </FormField>
            <Button type="submit" variant="secondary" icon={KeyRound} disabled={pwForm.busy}>
              {pwForm.busy ? 'Saving…' : 'Change password'}
            </Button>
          </div>
        </form>

        {/* Delete */}
        <div className="grid gap-3 py-5 sm:grid-cols-[200px_1fr]">
          <div>
            <p className="text-sm font-medium text-rose-600 dark:text-rose-400">Delete account</p>
            <p className="muted text-xs">Removes this account and all its data from this device.</p>
          </div>
          <div>
            {user.isDemo ? (
              <p className="muted text-sm">The demo account can’t be deleted. Use “Restore demo data” below to reset it.</p>
            ) : (
              <Button variant="danger" icon={Trash2} onClick={() => setDeleteOpen(true)}>
                Delete account…
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="mx-5 mb-5 flex gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
        <ShieldAlert className="h-4 w-4 shrink-0" />
        <p>
          Demo sign-in: your account and data live only in this browser on this device. They don’t sync to other devices, and clearing site data
          removes them. Export a backup below to keep a copy.
        </p>
      </div>

      <Modal
        open={deleteOpen}
        onClose={() => {
          setDeleteOpen(false)
          delForm.setValues({ password: '' })
        }}
        size="sm"
        title="Delete your account?"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmDelete} disabled={delForm.busy}>
              {delForm.busy ? 'Deleting…' : 'Delete forever'}
            </Button>
          </>
        }
      >
        <form onSubmit={confirmDelete} noValidate className="space-y-4">
          <p className="muted text-sm">
            This permanently removes <span className="font-semibold text-slate-700 dark:text-slate-200">{user.email}</span> and all of its tasks, journal entries, moods and settings from this
            device. This can’t be undone.
          </p>
          {delForm.errors.form && <FormAlert>{delForm.errors.form}</FormAlert>}
          <FormField id="del-pw" label="Enter your password to confirm" error={delForm.errors.password}>
            <PasswordInput id="del-pw" autoFocus autoComplete="current-password" value={delForm.values.password} onChange={(e) => delForm.set({ password: e.target.value })} error={delForm.errors.password} />
          </FormField>
        </form>
      </Modal>
    </Card>
  )
}
