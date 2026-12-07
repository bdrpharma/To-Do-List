import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authClient } from '@/auth'

const AuthContext = createContext(null)

/**
 * Exposes the signed-in user and auth actions to the app.
 * status: 'loading' → 'authenticated' | 'unauthenticated'.
 * All actions resolve to `{ data, error }` (error is an AuthError with `code`, `message`, `field`).
 */
export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', session: null })

  useEffect(() => {
    let active = true
    const apply = (session) => active && setState({ status: session ? 'authenticated' : 'unauthenticated', session })
    authClient.init().then(({ data }) => apply(data.session))
    const { data } = authClient.onAuthStateChange((_event, session) => apply(session))
    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [])

  const signIn = useCallback((args) => authClient.signInWithPassword(args), [])
  const signUp = useCallback((args) => authClient.signUp(args), [])
  const signOut = useCallback(() => authClient.signOut(), [])
  const requestPasswordReset = useCallback((email) => authClient.requestPasswordReset(email), [])
  const resetPassword = useCallback((args) => authClient.resetPassword(args), [])
  const updateProfile = useCallback((args) => authClient.updateProfile(args), [])
  const updateEmail = useCallback((args) => authClient.updateEmail(args), [])
  const changePassword = useCallback((args) => authClient.changePassword(args), [])
  const deleteAccount = useCallback((args) => authClient.deleteAccount(args), [])

  const value = useMemo(
    () => ({
      status: state.status,
      session: state.session,
      user: state.session?.user ?? null,
      signIn, signUp, signOut, requestPasswordReset, resetPassword, updateProfile, updateEmail, changePassword, deleteAccount,
    }),
    [state, signIn, signUp, signOut, requestPasswordReset, resetPassword, updateProfile, updateEmail, changePassword, deleteAccount],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
