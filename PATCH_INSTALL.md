# Campus Capsule M6.0.3 — VS Code installation

**Patch applies only to the working M6.0.2 checkout.** If your folder differs, use the M6.0.3 full-source ZIP instead. The change does not include new database migrations, dependencies, or Google/Supabase configuration.

1. On your current deployed site/localhost, open **Time Capsule → Backup & restore** and export a backup before replacing files. Do not clear your browser's site data.
2. Stop `npm run dev`. Extract `campus-capsule-m6-0-3-patch.zip` into your **existing M6.0.2 project root**, merging folders and overwriting matching files.
3. **Keep your `.env` / `.env.local` files as they are.** Never commit `.env`; never put your Google OAuth secret in Vercel/client code.
4. In the VS Code terminal run `npm run build`, then `npm run dev`. If dependencies aren't installed locally yet, run `npm install` first.
5. QA the 12 fixes using `docs/M6_0_3_FEEDBACK_FIXES.md`. In particular verify map overview on popup close, collapsing Wishlist, account tutorial across two browsers, and the page-turn animation.
6. Commit and push the source to GitHub; Vercel usually deploys automatically. Confirm the deployment includes **M6.0.3** before sharing it.

**No change** to the `supabase/setup.sql` schema, private archive storage, or guest/account IndexedDB format. The Time Capsule's full 3D open/unfurl redesign is scheduled for M6.1.
