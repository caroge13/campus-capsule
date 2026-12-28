# M3A — Map UX: decisions, changes, and testing

## Decisions locked for future work

- My Map launches immediately; Time Capsule is the separate, memory-forward browsing tab.
- Any **named campus location shown by the base map**, not only a manually curated set, should be interactive. The implementation queries visible named POI/building features. We exclude generic roads and geographical labels. Coverage is tied to the map provider's naming data.
- We distinguish three `Place.kind` types:
  - `landmark`: curated pin, contributes to the fixed exploration denominator if a note is saved;
  - `secondary`: named label with no pin icon, recordable but not part of featured-landmark progress;
  - `custom`: manually created memory pin, independent of the exploration challenge.
- Time Capsule's future signature motion: a **horizontal lidded cylinder**, lids sliding to each side, unrolling into a **vertically scrolling** scrapbook. This is scoped for M5, not M3A, and should support reduced-motion settings.
- Visual art direction: expressive yet edited, not desaturated or generic. More vibrant, scrapbook-like polish is deferred to M5.

## Implemented

1. **Map-attached editor for a new custom pin.** A temporary pin is drawn by MapLibre at the exact chosen lat/lng; its card is rendered through a React portal into a MapLibre popup for desktop so that the editor remains connected while the map moves. On screens ≤700px, the editor becomes a bounded bottom sheet and the map pans enough to reveal the temporary pin. The same flow is shared by double-click, long-press, and the explicit Drop a memory action. Cancel doesn't write anything.
2. **Stacked, scrollable previews.** Entries appear most recently **logged** first (`createdAt`), regardless of the time the event occurred (`eventDate`); latest status appears when more than one memory exists. Each entry can contain a photograph and an excerpt. Only the middle content area scrolls, leaving place title and actions available.
3. **Sticky full place viewer.** Its header and bottom Add Memory button are fixed within a flex column; only the entries list scrolls, on desktop and mobile.
4. **Named map label click handling.** MapLibre's style identifies symbol layers with visible text. Clicking a named POI/building feature selects a `secondary` place, without rendering an additional icon. The first saved memory persists it using the existing `customPlaces` store and existing DB schema. Names/coordinates are matched to known locations to avoid obvious duplicates. Named streets and generic geography are excluded. Native cursor changes to pointer on a selectable label.
5. **Time Capsule card numbering removed** as a preliminary M5 simplification.
6. **Pin popup close behavior:** a custom close action deselects the place, so selecting the same pin again reopens its preview reliably.

## Preservation and scope

- Keeps `campus-capsule-v1` and schema version 2 unchanged. Existing M1/M2 custom pins, notes, dates, and photos are not migrated or cleared.
- No new npm dependencies and no paid API calls. Free tiles require internet access.
- We did not implement walking routes, first/last visit aggregation, cloud accounts, or the vertical-scroll cylinder animation here.

## Testing focus

- Test both sides of the map and both desktop/mobile: some map-edge positions can still need popup placement tuning.
- Test a specific named basemap label (e.g. Taylor Library) at different zoom levels. If OpenFreeMap does not render it, it's not possible to select it from a label that doesn't exist; we can supply campus-specific label data in the next iteration.
- Test both short and many-entry memory places; confirm new entries lead the popup even when they describe older events.
- Test saved memories after reload on the same browser and host.
- Run `npm run build` locally. The packaging runtime could only parse the source due npm registry connectivity restrictions.
