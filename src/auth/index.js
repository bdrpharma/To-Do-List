/**
 * The one place the app chooses its auth backend.
 * To move to Supabase, implement the same methods in `supabaseAuthClient.js`
 * (see docs/AUTH.md for the method-by-method mapping) and export it here instead.
 */
export { localAuthClient as authClient, DEMO_ACCOUNT, AuthError } from './localAuthClient'
export * from './validation'
