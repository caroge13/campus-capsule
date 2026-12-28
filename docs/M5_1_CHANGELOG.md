# Campus Capsule · M5.1 (functional refinement)

**Builds on M4.** No IndexedDB schema change, no new npm dependencies, and no changes to user-generated memory records.

## Implemented

- **Place classification (automatic only):** distinguish `Parking lot`, `Bus stop`, `Campus eatery`, and `Campus spot` on map-label selection and in UI metadata. Uses available named-feature tags with cautious name matching. Existing places are categorized at display time, avoiding data migrations. Personal pins always default to `Campus spot`; no category picker was added. These categories do **not** affect the 16-featured-landmark exploration count.
- **Favicon:** locally bundled SVG showing the BookHeart book-and-heart emblem. `index.html` links `/favicon.svg`.
- **Custom memory editor positioning:** desktop anchored editor is now a map-relative portal beside a temporary pin, clamped to the map viewport on all edges and repositioned while panning or zooming. Works for double-click, long-press, and `Drop a memory`; mobile keeps the bottom-sheet approach with a visible location marker.
- **Fixed memory editor actions:** memory form uses three independent regions: fixed heading, scrolling middle, and truly fixed `Back / Save` footer. No more sticky-footer wiggle. Applies to adding and editing.
- **Larger, more memory-efficient ZIP backups:** increased file safety bound from 250 MB to **2 GB** (classic ZIP). Export writes Blob references and streams CRC verification rather than copying all photo bytes into an array buffer; import validates central-directory/local headers, sizes, and CRC in chunks and retains photo Blob slices. This still produces standard, *uncompressed* ZIP archives with the exact M4 backup manifest format. M4-created archives remain importable.
- **The TypeScript `Uint8Array` / `BlobPart` error in M4 is fixed** in the rewritten ZIP implementation.

## Limits and caveats

- **The 2 GB value is an application safety limit, not a guarantee that any device can export or restore that much.** Large files may take significant time, mobile browsers may terminate memory-heavy tasks, and IndexedDB quotas vary by device/browser.
- No automatic cloud syncing or backup: users must keep ZIP files elsewhere.
- This release deliberately leaves the bigger visual redesign and physical Time Capsule animation for M5.2/M5.3, using the approved hybrid visual direction with **Postcard Pop photo layouts**.
- Category detection is best-effort; some feature tiles expose labels but no useful type tags. Unknowns remain `Campus spot` rather than presenting an incorrect guess.

## Suggested smoke tests

1. Add a pin near **the top-right edge**, then near **the top-left**. Its editor and action footer should remain in the viewport. Pan the map while the editor is open: it should follow the marker.
2. Use **Drop a memory** then click the map. The same anchored editor should appear. Scroll its form: only the middle moves; footer and heading stay still.
3. Click a named parking lot, bus stop, restaurant/cafe if available on the map. Its popup/detail shows the inferred category. Create a custom pin: no category question appears.
4. Confirm browser tab favicon.
5. Download a backup, restore it in a **separate browser profile** and check photos, custom places and dates; also test importing an older M4 ZIP.
6. Run `npm run build` (the prior `zip.ts` TS2345 error should be gone).
