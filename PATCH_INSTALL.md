# M5.6C.1 — real-asset capsule + rollback of M5.6C map styling

**Apply this patch on top of your existing M5.6C project.** It contains the known-good M5.6B.2 map UI and a new image-based Capsule visual layer. If you already manually reverted M5.6C, you can still apply the patch; it will preserve M5.6B.2 map styling.

1. In your running app, open Time Capsule → Backup & restore → Export backup. Save the export separately.
2. Stop Vite (Ctrl+C).
3. Extract `campus-capsule-m5-6c1-patch.zip`. Copy `src/`, `public/`, `docs/` and the documents into your existing project **root**, replacing matching files.
4. **Keep the same browser origin** (`localhost` address and port) or IndexedDB will appear empty. Never clear site storage to fix a styling issue.
5. Run `npm run dev`, then `npm run build` locally.

Important: the patch deliberately overwrites `src/App.tsx` and `src/m5-6b.css` with their earlier M5.6B.2 versions. That is how the map styling is fully rolled back without undoing the wishlist, Explore, and map layering bug fixes. New `src/m5-6c1.css` is imported last in `src/main.tsx` and only targets `.cc-b` Time Capsule elements.

Smoke tests:
- My Map visually matches M5.6B.2 (search/button/nav positions; no M5.6C glossy controls).
- Explore star stays left of place name; wishlist row star/text are aligned.
- No MapLibre markers leak above the Time Capsule.
- Time Capsule displays photographed roller, real paper/metal/tape cutouts, ceramic magnets and instant-film photo frames. The real uploaded photo should fill the opening, not be obscured by it.
- Multi-photo memory strip and photo lightbox work; replay and reduced-motion behave normally.
- Creating/updating memories, backup export/import, and map pan/zoom still work.

No new npm dependencies and no IndexedDB schema changes. `public/art/ui/` from M5.6C can remain unused if you applied the patch over M5.6C.
