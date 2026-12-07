# DayFlow for Android (Capacitor)

DayFlow is packaged as a native Android app with [Capacitor](https://capacitorjs.com/). The same React code runs in the browser and in the app; native features are used only when running inside Android (`src/native/`).

| | |
|---|---|
| App name | DayFlow |
| Package ID | `com.dayflow.app` |
| Min Android | 8.0 (API 26) |
| Target / compile SDK | 37 |
| Web output | `dist/` → copied to `android/app/src/main/assets/public` |

## Requirements (Windows)

- Node.js 18+ and npm
- Android Studio (it includes the JDK at `C:\Program Files\Android\Android Studio\jbr` and the Android SDK at `%LOCALAPPDATA%\Android\Sdk`)

`android/local.properties` points Gradle at the SDK (`sdk.dir=C:/Users/<you>/AppData/Local/Android/Sdk`). Android Studio creates it automatically if it is missing.

## Everyday commands

```bash
npm install
npm run android:sync      # vite build + npx cap sync android
npm run android:open      # open the android/ project in Android Studio
npm run android:debug     # sync + build the debug APK with Gradle
npm run android:release   # sync + build the release APK (signed if keystore.properties exists)
```

The Gradle scripts need `JAVA_HOME`. In PowerShell:

```powershell
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
```

**APK locations**

- Debug: `android/app/build/outputs/apk/debug/app-debug.apk`
- Release: `android/app/build/outputs/apk/release/app-release.apk` (or `app-release-unsigned.apk` without a keystore)

Install a debug build on a connected phone (USB debugging on):

```bash
%LOCALAPPDATA%\Android\Sdk\platform-tools\adb install -r android\app\build\outputs\apk\debug\app-debug.apk
```

Or copy the APK to the phone and open it (allow "Install unknown apps" for your file manager).

After changing web code, always run `npm run android:sync` (or `npm run build && npx cap sync android`) before rebuilding the APK.

## Release builds

1. Create an upload/signing key once, and **keep it and its passwords safe**. You can't update an installed app without the same key.

   ```powershell
   & "C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe" -genkeypair -v `
     -keystore android\dayflow-release.jks -alias dayflow `
     -keyalg RSA -keysize 2048 -validity 10000
   ```

2. Create `android/keystore.properties`. It is git-ignored, along with `*.jks`:

   ```properties
   storeFile=dayflow-release.jks
   storePassword=YOUR_STORE_PASSWORD
   keyAlias=dayflow
   keyPassword=YOUR_KEY_PASSWORD
   ```

3. Bump `versionCode` (integer, +1 every release) and `versionName` in `android/app/build.gradle`.
4. Run `npm run android:release`. The release build is minified (R8) with resource shrinking. To publish on Google Play, build an App Bundle instead: `cd android && gradlew bundleRelease`, which produces `app/build/outputs/bundle/release/app-release.aab`.

## What changed for Android

| Area | Web | Android app |
|---|---|---|
| Export backup / `.ics` | Browser download | Writes the file and opens the Android share sheet (save to Files/Drive, send, …) |
| Import backup | File picker | Same file picker (Android document chooser) |
| Reminders | In-app toasts; desktop notifications while a tab is open | In-app toasts **plus** Android notifications scheduled ahead (next 30 days, up to 60), which fire even when the app is closed. Tapping one opens the task. Turn on in **Settings → Notifications → Phone notifications**. |
| Back button | — | Closes the open dialog / menu / drawer, then goes back, then minimizes the app at the top level |
| Status bar | — | Follows the app's light/dark theme; content respects notches and gesture bars (safe-area insets) |
| Splash / icon | favicon | DayFlow adaptive icon and light/dark splash (`assets/` sources, generated with `npx capacitor-assets generate --android`) |
| Fonts | Inter (bundled) | Same: bundled with the app, so it works offline |

Authentication and all data use `localStorage` inside the app's WebView, exactly as on the web (see [AUTH.md](AUTH.md)). Data persists across app restarts and updates. It is deleted if the app is uninstalled or its storage is cleared. Android's auto-backup (`allowBackup`) may restore it on a new phone signed in to the same Google account. The same demo-only security limitations apply. Use **Settings → Data → Export** for your own backups.

## Changing icons or the splash screen

Replace the PNGs in `assets/`, then regenerate:

- `icon-only.png`, `icon-foreground.png`, `icon-background.png`: 1024×1024
- `splash.png`, `splash-dark.png`: 2732×2732

```bash
npx capacitor-assets generate --android --iconBackgroundColor "#7c3aed" --splashBackgroundColor "#f8fafc" --splashBackgroundColorDark "#0a0c12"
```

The notification icon is `android/app/src/main/res/drawable/ic_stat_dayflow.xml`, a white vector that Android tints.

## Troubleshooting

- **`JAVA_HOME is not set`**: set it to Android Studio's `jbr` folder (see above), or build from Android Studio (**Build → Build App Bundle(s) / APK(s) → Build APK(s)**).
- **`SDK location not found`**: check `android/local.properties`.
- **Changes don't appear in the app**: run `npm run android:sync` before rebuilding.
- **Inspecting the WebView**: set `"webContentsDebuggingEnabled": true` in `capacitor.config.json`, sync, rebuild, then open `chrome://inspect` on your PC.
