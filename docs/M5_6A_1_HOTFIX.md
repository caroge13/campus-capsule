# M5.6A.1 — Marker anchoring hotfix

M5.6A introduced `.capsule-marker-anchor{position:relative}`, accidentally overriding MapLibre's required absolute geographic marker positioning. This made pins drift or disappear during map pan/zoom.

## Install over M5.6A

1. Extract this ZIP.
2. Replace **only** `src/m5-6a.css` in your existing Campus Capsule folder.
3. Refresh the page (hard refresh: Ctrl+Shift+R if stale styles remain).
4. Check pins while panning and zooming; test selecting The Spoke/The Wave to confirm overlapping-place chooser still works.

No other files changed. No dependency installation, database migration, or storage reset required. Your saved memories and pins should remain intact.

If you prefer to edit by hand instead, in `src/m5-6a.css` delete the single line `.capsule-marker-anchor{position:relative}` and leave other CSS unchanged.
