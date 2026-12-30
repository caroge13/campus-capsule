# Campus Capsule M6.0 — VS Code installation

**Patch is for M5.9 only.** If your current checkout differs, start from `campus-capsule-m6-0-full.zip` instead of mixing versions.

1. In your existing M5.9 app, open Time Capsule → Backup & restore and **export a ZIP backup**. Keep it off-browser. Guest IndexedDB data is tied to the exact site origin; don't clear site data.
2. Stop the dev server in VS Code. Unzip `campus-capsule-m6-0-patch.zip` into the root folder of your M5.9 project, **merge folders and replace matching files**. The ZIP contains only changed/new source/docs and this install guide. Keep your personal `.env` / `.env.local` untouched.
3. In VS Code terminal run `npm install` (if you don't already have the M5.9 dependencies), then `npm run build`, then `npm run dev`. Reload `http://localhost:5173`.
4. To enable real cloud sync, run `supabase/setup.sql` in your Supabase SQL Editor and verify Authentication → URL Configuration. Confirm the two `VITE_SUPABASE_*` variables are present in your local `.env`, and **also** in Vercel Environment Variables before redeploying. Never paste keys into chat. See `docs/M6_0_MAP_AUTH_CORNER_PEEL.md`.
5. Test guest data/peel/map first, then the actual sign-in/email and two-browser sync before promoting the Vercel deployment. Keep M5.9 backups until your tests pass.

No `node_modules`, `.env`, personal memories/photos, or Supabase service keys are packaged. A genuine Supabase login can't be tested without your own project's SQL, Auth settings and an email; it is not made real merely by pasting env keys.
