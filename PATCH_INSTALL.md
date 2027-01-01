# Campus Capsule M6.1.9 — Install over M6.1.8

This patch changes the **Time Capsule animation only**. It adds no npm dependencies, Supabase changes, database/schema changes, or new artwork.

1. In your current M6.1.8 app, export a **Backup & restore** ZIP containing your memories, and keep it somewhere safe.
2. Commit or copy your working project folder before upgrading.
3. Extract `campus-capsule-m6-1-9-patch.zip` **into the project root**, preserving its folders, and replace the matching files. Do **not** delete `.env.local`, site data, or `node_modules`.
4. Run `npm run build` and then `npm run dev` in VS Code.
5. Go to Time Capsule → **Replay opening** (returns to the static capsule) → **Open my capsule**. Check the lid, button spacing, and live graphite sheet reveal.
6. Test desktop/mobile, zero/many memories, and the ability to scroll and edit after opening before deploying to Vercel.

**Full ZIP alternative:** unzip the full source into a *new* directory and copy your existing `.env.local` there. Never commit your Supabase secrets.

For precise changes and QA scope, see `docs/M6_1_9_PHYSICAL_SHEET_HANDOFF.md`.

**QA caveat:** TSX/CSS checks and isolated Chromium animation/DOM previews passed, but an integrated `npm run build` could not be completed in this authoring environment (npm dependencies unavailable). Your local app test is the final verification.
