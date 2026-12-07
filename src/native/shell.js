import { isNative } from './platform'

const OVERLAY = '[role="dialog"], [role="menu"], [data-mobile-drawer]'
const COLORS = { light: '#f8fafc', dark: '#0a0c12' }

/**
 * Android app shell: hide the splash once React has painted, wire the hardware back
 * button and mark <html> so CSS can target the app. No-op in the browser.
 */
export async function initNativeShell() {
  if (!isNative) return
  document.documentElement.classList.add('native-app')

  const [{ App }, { SplashScreen }] = await Promise.all([import('@capacitor/app'), import('@capacitor/splash-screen')])

  // Back button: close the top overlay (modal, menu, drawer) → go back → leave the app.
  App.addListener('backButton', ({ canGoBack }) => {
    if (document.querySelector(OVERLAY)) {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      return
    }
    const atRoot = ['/', '/login'].includes(window.location.pathname)
    if (canGoBack && !atRoot) window.history.back()
    else App.minimizeApp().catch(() => App.exitApp())
  })

  requestAnimationFrame(() => setTimeout(() => SplashScreen.hide({ fadeOutDuration: 250 }).catch(() => {}), 50))
}

/** Match the Android status/navigation bar icons and colour to the app theme. */
export async function applySystemBarsTheme(dark) {
  if (!isNative) return
  const { StatusBar, Style } = await import('@capacitor/status-bar')
  // Style.Dark = light icons for a dark background.
  await StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }).catch(() => {})
  // Only has an effect on Android < 15, where the app is not drawn edge-to-edge.
  await StatusBar.setBackgroundColor({ color: dark ? COLORS.dark : COLORS.light }).catch(() => {})
}
