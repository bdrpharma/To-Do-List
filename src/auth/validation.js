/** Form validation shared by the auth pages and the auth client. Each returns an error string or null. */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const normalizeEmail = (email = '') => email.trim().toLowerCase()

export function validateEmail(email) {
  const v = normalizeEmail(email)
  if (!v) return 'Enter your email address.'
  if (v.length > 254 || !EMAIL_RE.test(v)) return 'Enter a valid email address, like name@example.com.'
  return null
}

export function validateName(name) {
  const v = (name ?? '').trim()
  if (!v) return 'Enter your name.'
  if (v.length < 2) return 'Name must be at least 2 characters.'
  if (v.length > 50) return 'Name must be 50 characters or fewer.'
  return null
}

export const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { id: 'upper', label: 'An uppercase letter', test: (p) => /[A-Z]/.test(p) },
  { id: 'lower', label: 'A lowercase letter', test: (p) => /[a-z]/.test(p) },
  { id: 'number', label: 'A number', test: (p) => /\d/.test(p) },
]

/** Password rules for new passwords (sign up, reset, change). */
export function validateNewPassword(password) {
  const p = password ?? ''
  if (!p) return 'Choose a password.'
  if (p.length > 128) return 'Password must be 128 characters or fewer.'
  const failed = PASSWORD_RULES.find((r) => !r.test(p))
  return failed ? `Password needs ${failed.label.toLowerCase()}.` : null
}

export const validateConfirm = (password, confirm) => (!confirm ? 'Confirm your password.' : password !== confirm ? 'Passwords don’t match.' : null)

/** 0–4 strength score with a label, for the strength meter. */
export function passwordStrength(password = '') {
  if (!password) return { score: 0, label: '' }
  let score = PASSWORD_RULES.filter((r) => r.test(password)).length - 1 // 0..3
  if (/[^A-Za-z0-9]/.test(password)) score++
  if (password.length >= 12) score++
  score = Math.max(0, Math.min(4, score))
  return { score, label: ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'][score] }
}
