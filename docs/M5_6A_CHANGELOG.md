# M5.6A · Map UX & data consistency

Based on the tested M5.5 codebase. **No database migration or new package dependencies.**

## Data behaviour

- Saving a memory or visit-only check-in clears that place's `explorePlaces` bookmark *in the same Dexie transaction*. Photo-write failures cannot commit half a visit/wishlist state.
- `lib/wishlist.ts` reconciles legacy saved places that were already visited (by memory or `placeVisits.visited === true`). Idempotent; also invoked after a backup restoration.
- Memory-backed visits remain memory-backed; we do not fabricate a visit-only record.
- Undo for visit-only check-ins stores the previous placeVisit and bookmark snapshot in ephemeral React state, restoring them transactionally when the user clicks Undo. For a newly created custom pin with no other references it also deletes the tentative custom place. Undo expires after 6.5s and is not a persisted history stack.
- Existing saved memories, photo blobs, visit dates, and ZIP schemas remain unchanged. Obsolete wishlist stars are intentionally discarded as specified.

## UX

- Three consistent marker states: beige unvisited, coral checkmark visited, cobalt star desired; a contextual legend clarifies them.
- A tiny completion animation (respecting reduced motion) and transient Undo confirmation for visit-only check-ins.
- Star action uses a borderless icon next to the title; visited places display a check instead of inviting another star.
- Curated editorial starters before the big alphabetical list; no unverified student-popularity claims.
- Nearby marker chooser for multiple pinned places within 23m (e.g., shared buildings). Pinned route-start selection still selects a point without opening a chooser.
- Spotlight walkthrough now includes exploring and saving a personal bucket list (5 steps, skippable, replayable).
- Undated memory cards distinguish when an entry was **logged** from when an event occurred.

## Time Capsule

- Full opening once per browser-tab session (tracked with `sessionStorage`); quick re-entry transition thereafter, plus Replay/Skip.
- Removed decorative capsule engraving; M5.6B will tackle a visually more convincing magnetic-material transformation and diverse reusable illustrated magnets.

## Files changed

- `src/App.tsx`
- `src/components/MapCanvas.tsx`
- `src/components/GuidedTour.tsx`
- `src/components/CapsuleReveal.tsx`
- `src/lib/wishlist.ts` (new)
- `src/m5-6a.css` (new)
- `src/main.tsx`
- `README.md`
- `docs/M5_6A_CHANGELOG.md` (new)

## Testing performed in delivery environment

- TypeScript/TSX source parsed for syntax; CSS parsed for syntax.
- Pure reconciliation helper checked against mock IndexedDB-style tables: visited by memory, visit-only, an unvisited star, and repeated cleanup.
- Isolated Chromium layout checked at 320, 390, 768, and 1360px for full-width place names, nearby chooser containment, Undo hit target, and lack of document horizontal overflow.
- Patch/full archive integrity checked.

**Not verified:** complete Vite production build (npm registry unavailable), actual Western map interactions, Dexie integration with a live browser database, device GPS, and the live routing API. Run `npm run build` and complete the checklist in the README locally.
