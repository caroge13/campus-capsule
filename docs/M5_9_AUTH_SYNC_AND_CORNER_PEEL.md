# M5.9 — Sign-in, guest isolation, cloud archive, top-right corner peel

## Scope
- New welcome transition begins with a **top-right lifted paper corner**, not a left-spine book flip. Reduced-motion bypasses animation.
- Guest mode remains `campus-capsule-v1` IndexedDB. Signed-in archives are isolated into per-account databases (`campus-capsule-v1-account-<uid>`).
- Email magic-link sign-in via Supabase Auth, *only* when deployment env vars and Supabase configuration have been supplied.
- Authenticated account ZIP archives live in a private Supabase Storage bucket, with an RLS-protected version pointer (`capsule_archives`). Archives include compressed photos, memories, visits, wishlists, and custom places.
- A background 3.5-second debounced cloud sync uploads a complete archive when account data changes. A version-checked SQL RPC rejects silent multi-device overwrites.
- User-controlled guest → account import preserves existing account memories and leaves guest data untouched.
- Account & sync dialog: status, retry, local backup, guest import, sign out, and explicit conflict resolution.

## Deployment required for real sign-in
1. Create a Supabase project.
2. Run `supabase/setup.sql` in Supabase **SQL Editor**. No service-role key belongs in the client.
3. Confirm Email authentication is enabled. Configure Authentication → URL Configuration: use your canonical Vercel URL as Site URL and allow `http://localhost:5173/**` and `https://<your-project>.vercel.app/**` as redirect URLs. (Add any custom domain explicitly.)
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Supabase **publishable / anon** key) to `.env.local` and Vercel Environment Variables. Never use a secret or service-role key.
5. Run `npm install` (adds `@supabase/supabase-js`), then `npm run build`.
6. Local and private Vercel smoke test with **two devices or browsers** and a real email address, then verify RLS separation with two distinct accounts before public launch.
7. For public usage, configure production-grade transactional email / email limits, privacy policy, and account deletion process. This package doesn't claim those operations are done.

When env vars are unset, **Continue as guest works** and sign-in honestly says it has not been configured. The Sign in button is not a dummy account: it sends an actual magic link once the backend is set up.

## Data safety
- The original guest database remains untouched by sign-in, sign-out, or account imports.
- Cloud data is read only with a signed-in Supabase session; RLS restricts each user to their archive metadata and private ZIP folder.
- Conflicting remote/local revisions are **never** merged or replaced automatically. Download a local backup before choosing a version.
- Sync is currently **whole-archive ZIP** (50 MB maximum on this initial setup), not incremental photo upload. This preserves compatibility with existing backup validation but can get slow for large collections. Consider per-photo incremental syncing before broad release if pilots hit the limit.
- This version protects against ordinary simultaneous edits using optimistic locking; it is not a realtime collaborative editor.
- Supabase Storage private means no public URLs. Archives aren't end-to-end encrypted: the hosting provider can technically access their contents, as with normal hosted databases.
- Sign out clears the session and returns to the guest database. Local account cache persists on that browser; privacy-sensitive shared-device deletion is a later policy/setup consideration.

## QA checklist
- [ ] Guest with pre-existing data: all memories/photos/visits still present and backup works.
- [ ] Signed-out guest sees honest in-browser storage disclaimer.
- [ ] Email magic link signs in and loads separate empty account archive.
- [ ] Import guest memories explicitly; account shows merged records, guest originals still present.
- [ ] Create/edit/delete a memory (with photo), wait for cloud status synced, then sign in on another browser and verify.
- [ ] Verify both accounts cannot read each other's ZIPs or metadata via Supabase RLS.
- [ ] Edit two devices offline then reconnect: the second detects conflict instead of silently overwriting.
- [ ] Test cloud failure/airplane mode: local data stays and status warns.
- [ ] Test top-right fold on desktop/mobile; prefers-reduced-motion opens without peel.
- [ ] Original 54 pins and capsule UI unchanged.

## Validation performed here
Source syntax and catalogue integrity; complete Vite build and live Supabase E2E were unavailable because this environment cannot fetch npm packages or access the user's backend. **Do not assume authentication is production-tested until the QA checklist is run.**
