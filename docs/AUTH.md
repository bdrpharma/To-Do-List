# DayFlow authentication (local demo)

> **Demo-only.** DayFlow's sign-in runs entirely in the browser. It has no server, so it **does not protect your data**: it keeps people who share the device out of each other's accounts *within the app*. Do not store anything sensitive, and do not reuse a real password. See [Security limitations](#security-limitations).

## What it does

- **Sign up / sign in / sign out.** Any number of accounts per device, identified by email.
- **Demo account.** It is always present and comes pre-filled with sample data:

  | Email | Password |
  |---|---|
  | `demo@dayflow.com` | `DayFlow@123` |

  New accounts start with three short onboarding tasks.
- **Forgot / reset password.** Request a 6-digit code. Because there is no email service, the code appears in a **"Demo inbox"** panel on the reset page.
- **Persistent login.**
  - With **"Keep me signed in on this device"** checked (the default), the session is kept in `localStorage` for 30 days and survives closing the browser.
  - Unchecked, it lasts only for the current tab (`sessionStorage`).
- **Protected routes.**
  - Signed-out visitors are sent to `/login`, then returned to the page they asked for.
  - Signed-in users who open `/login` or `/signup` are sent to the app.
- **Per-user data.** Tasks, journal entries, moods, profile, notifications, theme, accent and view settings are stored under the account's unique ID. One account never reads or writes another's keys.
- **Account management** (Settings → Account, or the avatar menu):
  - change your display name;
  - change your email (password required);
  - change your password (signs out your other sessions);
  - delete your account and its data (password required; not available for the demo account).
- **Cross-tab sync.** Signing in or out in one tab updates the app's other open tabs.

### How this works across devices

Each browser on each device keeps **its own** set of accounts. If friends open DayFlow on their own phones or laptops, each of them signs up there. Their data stays on their device and never syncs. The demo account exists on every device, but each device has its own separate copy of its data.

To move data between devices, use **Settings → Data → Export** on one device and **Import** on the other.

## Architecture

```
src/auth/
├── index.js             # public entry: exports `authClient` (swap point for Supabase)
├── localAuthClient.js   # the local implementation (accounts, sessions, reset codes, lockout)
├── crypto.js            # PBKDF2-SHA256 / SHA-256 via Web Crypto, with a pure-JS fallback
├── storage.js           # key layout, per-user data removal, legacy migration
└── validation.js        # email / name / password rules, strength meter
src/context/
├── AuthContext.jsx      # React state: status, session, user, and actions
└── StorageScope.jsx     # supplies the current user ID to useLocalStorage
src/components/routing/RouteGuards.jsx   # ProtectedRoute, PublicOnlyRoute, SplashScreen
src/pages/auth/          # Login, Signup, ForgotPassword, ResetPassword
src/components/auth/     # AuthLayout, form controls, UserAvatar, AccountSettings
```

- **UI → `AuthContext` → `authClient`.** Pages never touch storage directly. `AuthContext` calls the client and listens to `onAuthStateChange`.
- **Data scoping.**
  - `ProtectedRoute` renders `<StorageScope key={user.id}>` around the theme, data and notification providers.
  - `useLocalStorage` reads the scope and prefixes every key with `dayflow:u:<userId>:`.
  - Because the scope is keyed by user ID, switching accounts remounts the whole app tree, so nothing from the previous user stays in memory.
- **Client API.** It mirrors `supabase.auth`. Every method resolves to `{ data, error }`, where `error` is an `AuthError` with `code`, `message` and an optional `field` that the forms use for inline errors.

### Storage layout (`localStorage`)

| Key | Contents |
|---|---|
| `dayflow:auth:users` | Account records: `id, email, name, avatarColor, createdAt, lastSignInAt, salt, iterations, passwordHash, sessionVersion`, plus a pending reset (`resetCodeHash, resetExpiresAt, resetAttempts`) |
| `dayflow:auth:session` | The current session when "keep me signed in" is on (otherwise in `sessionStorage`): `userId, token, version, remember, createdAt, expiresAt` |
| `dayflow:auth:attempts` | Failed sign-in counters and lockout times, per email |
| `dayflow:auth:legacy-migrated` | Set once pre-auth data has been moved into the demo account |
| `dayflow:u:<userId>:<key>` | That user's data: `tasks`, `journal`, `moods`, `profile`, `notifications`, `theme`, `accent`, `task-view`, … |
| `dayflow:theme`, `dayflow:accent` | The last-used theme, so the login screen and first paint match it |

Plain-text passwords are never stored.

### Security measures (and what they're worth here)

| Measure | Detail |
|---|---|
| Password hashing | PBKDF2-SHA256, 100,000 iterations, random 16-byte salt per user; constant-time comparison |
| Password rules | At least 8 characters, with upper-case, lower-case and a number; strength meter |
| Brute-force lockout | After 5 failed sign-ins, the email is locked for 30 s, doubling each time up to 15 min |
| Generic sign-in error | "Incorrect email or password" does not reveal which part was wrong |
| Reset codes | 6 random digits, stored only as a SHA-256 hash, valid for 15 min, at most 5 attempts, single use |
| Session invalidation | Changing or resetting a password increments `sessionVersion`, which invalidates every other session |
| Session expiry | Remembered sessions expire after 30 days |

These stop casual misuse in the UI. They do **not** stop anyone who can open DevTools.

## Security limitations

This is **not** production authentication. Specifically:

1. **No server, no secret.**
   - Everything (account records, password hashes, sessions and all user data) sits in the browser's storage, unencrypted.
   - Anyone with access to the device or browser profile can read every account's tasks and journal entries in DevTools, edit a session to impersonate another user, or delete accounts.
   - The sign-in screen is a UI gate, not a security boundary.
2. **Hashes can be attacked offline.** Anyone who copies `dayflow:auth:users` can attempt to guess passwords without limit. The lockout only applies inside the app.
3. **Reset codes are shown on screen.** Anyone at the device can reset any local account's password if they know its email. The reset proves nothing about who you are.
4. **No email verification.** Any email address can be registered, including ones you don't own.
5. **Local only.**
   - No sync, no backup and no multi-device access.
   - **Clearing site data, using private browsing, or uninstalling the browser deletes the accounts and their data permanently.** Use Export regularly.
6. **Other browser limits.**
   - `localStorage` is limited to roughly 5–10 MB per site.
   - Any script running on the same origin (for example a malicious browser extension or an XSS bug) can read everything.
7. **The demo password is public.** Anyone can sign in to the demo account on any device, by design.

**Do not** use DayFlow's local auth for real personal or sensitive data, and **never reuse a real password** here.

## Migrating to Supabase

The UI depends only on `authClient` from `src/auth/index.js` and on `AuthContext`. To migrate:

1. `npm i @supabase/supabase-js` and create `src/auth/supabaseAuthClient.js` that wraps `supabase.auth` with the same method names and `{ data, error }` results. Map Supabase errors to `AuthError` codes and fields so the inline form errors keep working.
2. Change the export in `src/auth/index.js` to `export { supabaseAuthClient as authClient }`.
3. Move user data from `useLocalStorage` to tables with **row-level security** (`user_id = auth.uid()`). `AppDataContext` is the only place that reads and writes tasks, journal, moods and profile.
4. Drop the demo inbox. Supabase emails the reset link, and `/reset-password` handles the `PASSWORD_RECOVERY` event instead of a code.

| Local client | Supabase |
|---|---|
| `init()` / `getSession()` | `supabase.auth.getSession()` |
| `onAuthStateChange(cb)` | `supabase.auth.onAuthStateChange(cb)` |
| `signUp({ name, email, password })` | `supabase.auth.signUp({ email, password, options: { data: { name } } })` |
| `signInWithPassword({ email, password, remember })` | `supabase.auth.signInWithPassword({ email, password })` (persistence is set via `createClient` `auth.persistSession` / `storage`) |
| `signOut()` | `supabase.auth.signOut()` |
| `requestPasswordReset(email)` | `supabase.auth.resetPasswordForEmail(email, { redirectTo })` |
| `resetPassword({ email, code, password })` | `supabase.auth.updateUser({ password })` after the recovery link signs the user in (or `verifyOtp({ email, token, type: 'recovery' })` for code-based reset) |
| `updateProfile({ name })` | `supabase.auth.updateUser({ data: { name } })` |
| `updateEmail({ email, password })` | `supabase.auth.updateUser({ email })` (Supabase sends a confirmation email) |
| `changePassword({ currentPassword, newPassword })` | re-authenticate, then `supabase.auth.updateUser({ password })` |
| `deleteAccount({ password })` | an Edge Function using the service role: `auth.admin.deleteUser(id)` |
| `user.isDemo` | a seeded demo user, or remove |

## Testing

These flows were verified end to end in Chrome:

- protected-route redirect and return;
- form validation; wrong password; lockout;
- demo sign-in; sign-up of two more users with email normalization; duplicate-email rejection;
- data isolation between all three accounts;
- remembered vs. tab-only sessions; persistence in a new tab; cross-tab sign-out;
- forgot/reset with wrong and right codes; the old password rejected after reset;
- no plain-text passwords in storage; all app pages rendering per user;
- the mobile login layout.
