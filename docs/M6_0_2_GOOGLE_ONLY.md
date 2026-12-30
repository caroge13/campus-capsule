# Campus Capsule M6.0.2 — Google-only sign-in

Based on M6.0.1. This is a narrowly scoped auth UI/provider update: `src/lib/auth.ts`, `src/components/WelcomeScreen.tsx`, and `src/m6-0.css`. No schema migration or new npm dependencies.

## Install
1. Back up any existing guest or account memories using Time Capsule → Backup & restore before switching authentication methods.
2. Extract the M6.0.2 PATCH into the M6.0.1 project directory, overwriting the three named files. Or use the full-source archive in a new directory and carry over your local `.env`.
3. Keep `VITE_SUPABASE_URL` (base `https://YOUR-REF.supabase.co`) and `VITE_SUPABASE_ANON_KEY` (public/publishable key) unchanged. Do not add the Google Client Secret to `.env` or Vercel.
4. Run `npm install`, `npm run build`, and `npm run dev`; test Google OAuth locally before pushing/redeploying on Vercel.

## Google Cloud setup (browser-based OAuth via Supabase)
1. Visit https://console.cloud.google.com/ and create/select a free Google Cloud project (e.g., Campus Capsule Auth).
2. Open Google Auth Platform (Branding, Audience, Clients). Configure app name `Campus Capsule` and a support email. Choose External audience (unless everyone belongs to your Google Workspace organization). Use the ordinary OpenID Connect `openid`, `email`, `profile` identity scopes; do not request Drive or other sensitive scopes.
3. Under Clients, choose Create Client → OAuth client ID → Web application. Example client name: Campus Capsule Web.
4. Under Authorized JavaScript origins, add `http://localhost:5173` and `https://YOUR-VERCEL-PROJECT.vercel.app` (ORIGIN ONLY, no trailing path). Note: Supabase hosted redirect is what actually processes OAuth; origins are included per Supabase's web setup guidance.
5. Under Authorized redirect URIs, add **exactly** the callback from Supabase → Authentication → Providers → Google: `https://YOUR-SUPABASE-REF.supabase.co/auth/v1/callback`. It must NOT be your Vercel page. Create the client and copy its Client ID and Client Secret.
6. In Supabase → Authentication → Sign In / Providers → Google, enable Google and paste the Client ID and Client Secret; Save. The secret stays ONLY in the Supabase dashboard.
7. In Supabase → Authentication → URL Configuration, set Site URL to the production Vercel URL and allow `http://localhost:5173/**` and `https://YOUR-VERCEL-PROJECT.vercel.app/**` as Redirect URLs. OAuth redirects back to the webpage that initiated it. Keep exact URL matching in mind if you later use custom or preview deployment domains.
8. If the Google Cloud console offers Testing vs Production, Testing is appropriate for private testing. Follow its Audience/Test user instructions if your configuration requires listing testers; basic profile/email-only scopes have special exemptions from Google's usual testing-user limits. Check the current dashboard rather than assuming every app requires verification. Switch to Production/publish when ready and review Google's branding/policy requirements.
9. Only after successfully testing Google login, optionally disable Email sign-in in Supabase → Authentication → Providers → Email to enforce Google-only sign-in on the backend. This might block access to preexisting email-only users. Protect any existing account memories first.

## Vercel
- Keep the same two public Supabase env vars (under Settings → Environment Variables). No Google credentials belong on Vercel.
- Commit and push M6.0.2. A connected Vercel project usually auto-deploys on push. Check the new deployment is Ready.
- Recheck the deployed origin in Supabase Redirect URLs and Google Cloud Authorized JavaScript origins.

## QA
- On localhost: guest can enter without Google; Sign in with Google opens Google's hosted login page; redirect lands back at localhost and restores the signed-in archive after reload.
- On Vercel: repeat; cloud sync still works in a second browser with the same Google account; guest data is not automatically merged.
- Sign out: previous account data remains in its own local IndexedDB scope; guest mode appears.
- If you previously used email magic-link auth, Supabase may link Google to the existing user when the verified email matches, but **do not assume linking**. Verify your original archive is present before creating/removing anything. Export a backup first.
- Errors: `redirect_uri_mismatch` → check Google's exact Supabase callback; `redirect URL not allowed` or wrong landing site → check Supabase URL Configuration; `provider is not enabled` → check Supabase Google provider; cloud-sync failures → verify existing `supabase/setup.sql` RLS/storage from M6.0.1.

## Verification status
Code was checked using global TypeScript parser/transpiler and static inspection. Full Vite dependency build and live Google/Supabase round trip require local credentials, installed npm dependencies, and your own Google Cloud console.

Official guides: https://supabase.com/docs/guides/auth/social-sign-in/auth-google and https://supabase.com/docs/guides/auth/redirect-urls
