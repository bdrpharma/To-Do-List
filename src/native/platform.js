import { Capacitor } from '@capacitor/core'

/** True inside the Android (Capacitor) app, false in a normal browser. */
export const isNative = Capacitor.isNativePlatform()
export const platform = Capacitor.getPlatform() // 'android' | 'ios' | 'web'
