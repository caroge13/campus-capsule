# Campus Capsule — M2: Photos & memory-led Time Capsule

**Upgrade base:** M1.2. **No database reset.** **Date:** December 27, 2026.

## Product changes

- **After saving:** the edit modal closes, the new or existing pin is selected, and a subtle confirmation toast appears. The full-width/right-side place details drawer is **not** opened automatically. You can still choose "View memories" from a pin popup to open the full place collection.
- **Photo attachments:** add up to **8 images per memory**, including multiple files in one selection. Preview photos before saving; remove selected photos. On edit, add or remove images without rewriting the memory.
- **Photo handling:** client-side resizing to at most **1600 px** on the longest edge, JPEG quality 0.83. The files remain on this device in IndexedDB; no upload, cloud storage, or API costs. File types must be supported by your browser (JPEG/PNG recommended); each source must be <=32 MB. Transparency is backed with white.
- **Time Capsule:** cards now prioritize photographs where they exist, followed by the written memory; names of locations remain secondary. Tap any thumbnail for an expanded photo viewer, including next/previous controls and keyboard shortcuts (left/right arrows, Escape).
- **Place detail views:** each saved entry can include a photo grid; multiple memories still live under the same pinned place.
- **Map popups:** selected pins can preview a photo from their latest memory, still attached horizontally to the corresponding location.
- **Dates:** M1.2 year-only, month-and-year, and full-date options are retained.

## Data compatibility

The database **name is unchanged:** `campus-capsule-v1`. Dexie IndexedDB **schema version 2** adds a new `photos` table (`id`, `memoryId`, `order`) to existing `customPlaces` and `memories` stores. Existing entries and custom pins are retained in-place; no destructive migration. New photos are separate Blob records, not base64 strings in memory text. Saving a memory and its photos is one database transaction. Deleting a memory also deletes its photo records.

This is still a **local-only prototype**: photos and text can be lost if you clear site data, use incognito/private browsing, change browser/profile/device, or exceed storage quotas. Before populating real sentimental memories, arrange a backup. Export and optional cloud sync are upcoming milestones. Browser storage limits differ by device.

## Install over M1.2

1. Stop the Vite dev server (Ctrl+C) if it is running.
2. Open your **existing** VS Code project. Unzip `campus-capsule-m2-patch.zip`, then copy the entire `src` folder into the project, merging/replacing files. Copy `docs/M2_CHANGELOG.md` if you want the changelog.
3. Keep the existing `.git` folder, `package.json`, and Vercel configuration. **Do not clear browser data.**
4. Restart: `npm run dev`.
5. Open on the **same hostname/port** you used for M1.2 (usually `http://localhost:5173`) so the existing local diary remains accessible. A different local origin is a separate browser database.
6. Check compilation with `npm run build`.

Or use the complete `campus-capsule-m2.zip` folder as a fresh source project; to retain your existing browser diary, keep the same origin. A complete fresh project may need `npm install` once.

## Acceptance checklist

- [ ] Previous M1.2 custom pins and text memories still show up.
- [ ] Add a memory with 2–3 JPEG/PNG photos at a landmark; see thumbnails before saving.
- [ ] Save it; no full place sidebar opens. The pin's attached popup remains usable.
- [ ] Open **Time Capsule**; the new memory shows photographs above its written text. Enlarge a photo and use arrows.
- [ ] Return to the map and open that place; its photo grid appears under the correct memory.
- [ ] Add a second memory at the same pin and see both entries.
- [ ] Edit the first entry: remove one photo, add a new one, and save. Reload the browser and check the photos persisted correctly.
- [ ] Delete one memory and confirm its photos are removed while other memories stay intact.
- [ ] Confirm double-click, long-press, map zoom, marker anchoring, and flexible dates still work.

## Verification performed

The full TypeScript/TSX source was syntax-transpiled without parse diagnostics, and the new schema/add-edit-delete references were statically reviewed. A complete `npm install`/`npm run build` and end-to-end browser verification were **not available here**, because the npm registry could not be resolved. Please run the build locally and share any compiler error messages or screenshots; do not interpret a parsing check as a production build.

## Later milestones

- M3: richer exploration/visited states, first/last visit, and walking routes.
- M4: reliable export/backup and data portability.
- M5–M6: further scrapbook polish, mobile refinements, installable PWA, and public deployment.
- M7: accounts/cloud backups before promoting widely.
