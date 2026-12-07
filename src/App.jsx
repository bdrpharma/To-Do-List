import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AuthProvider } from '@/context/AuthContext'
import { ToastProvider } from '@/context/ToastContext'
import { AppLayout } from '@/components/layout/AppLayout'
import { ProtectedRoute, PublicOnlyRoute, SplashScreen } from '@/components/routing/RouteGuards'
import { Skeleton } from '@/components/ui'
import Dashboard from '@/pages/Dashboard'
import Login from '@/pages/auth/Login'

// Dashboard and Login load eagerly; other pages are split into their own chunks.
const Signup = lazy(() => import('@/pages/auth/Signup'))
const ForgotPassword = lazy(() => import('@/pages/auth/ForgotPassword'))
const ResetPassword = lazy(() => import('@/pages/auth/ResetPassword'))
const Tasks = lazy(() => import('@/pages/Tasks'))
const CalendarPage = lazy(() => import('@/pages/Calendar'))
const Journal = lazy(() => import('@/pages/Journal'))
const Mood = lazy(() => import('@/pages/Mood'))
const Analytics = lazy(() => import('@/pages/Analytics'))
const Settings = lazy(() => import('@/pages/Settings'))
const NotFound = lazy(() => import('@/pages/NotFound'))

function PageFallback() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-9 w-48" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-2xl" />
    </div>
  )
}

const page = (Component) => (
  <Suspense fallback={<PageFallback />}>
    <Component />
  </Suspense>
)

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Suspense fallback={<SplashScreen />}>
            <Routes>
              {/* Public: only for signed-out visitors */}
              <Route element={<PublicOnlyRoute />}>
                <Route path="login" element={<Login />} />
                <Route path="signup" element={<Signup />} />
                <Route path="forgot-password" element={<ForgotPassword />} />
                <Route path="reset-password" element={<ResetPassword />} />
              </Route>

              {/* Protected: requires a signed-in user; data is scoped to that user */}
              <Route element={<ProtectedRoute />}>
                <Route element={<AppLayout />}>
                  <Route index element={<Dashboard />} />
                  <Route path="tasks" element={page(Tasks)} />
                  <Route path="calendar" element={page(CalendarPage)} />
                  <Route path="journal" element={page(Journal)} />
                  <Route path="mood" element={page(Mood)} />
                  <Route path="analytics" element={page(Analytics)} />
                  <Route path="settings" element={page(Settings)} />
                  <Route path="*" element={page(NotFound)} />
                </Route>
              </Route>
            </Routes>
          </Suspense>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}
