import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'

/** Sign out, land on a clean /login (no "return to" page), and confirm with a toast. */
export function useSignOut() {
  const { signOut, user } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  return useCallback(async () => {
    const email = user?.email
    await signOut()
    navigate('/login', { replace: true, state: { email } })
    toast('Signed out', 'info', { description: 'Your data stays safe on this device.' })
  }, [signOut, navigate, toast, user?.email])
}
