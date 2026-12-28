# Campus Capsule M5.2 — Design foundation and popup boundary fix

This is a drop-in update over the working M5.1 build. No database migration, no new packages, no new map provider and no deletion of existing content.

## Resolved interaction issue

**Previously:** Selected-place previews (including Taylor Library and Weldon Library) still used MapLibre side-anchored popups. A tall popup centered vertically on a point near the top or bottom could escape the visible map. The floating Drop a memory control could obscure the preview too.

**Now:** `MapCanvas.tsx` renders selected-place previews in a map-relative overlay and positions them with `src/lib/popupGeometry.ts`. It measures the card, places it on the better side of the marker when possible, clamps the entire card vertically and horizontally, and draws a subtle connector to the actual map point. For a narrow central pin, it falls above/below rather than placing an unreadably thin popup over the coordinate. It follows panning/zooming and resizes with the card. The floating Drop a memory control is hidden while a place preview or editor is open.

This applies equally to featured pins, custom pins, and named no-pin map labels.

## Visual-system foundation

- Dedicated `src/m5-2.css` imports after legacy styles in `src/main.tsx` to minimize regression risk.
- Coral action vs decorative coral, cobalt exploration affordances, butter accent, warm cream and ink text.
- Refined brand treatment, search, nav, pin states, form actions, memory viewer, backup dialog and route controls.
- Photo-forward Time Capsule memory cards with responsive photo treatments; the vertical illustrated scroll is *M5.3*, not yet present.
- Simplified copy and swapped the previous decorative brand star for the BookHeart mark.
- Full implementation/usage standards are in `M5_2_DESIGN_SYSTEM.md`.

## QA

Source tests: geometry tested at desktop, tablet, and mobile sizes with pins at extreme viewport edges; all computed cards stayed within map bounds. Browser-rendered isolated preview tests (top/bottom desktop, top and centre mobile) also passed bounding-box checks. All TS/TSX modules passed syntax transpilation and CSS parsed with no top-level errors. A complete live MapLibre/Vite production build **has not been performed** in the sandbox due unavailable dependencies, so run `npm run build` locally and visually verify Western labels/pins.

## Suggested local test cases

1. Click Taylor Library near the top of the map. The full title and buttons should stay visible.
2. Click Weldon near a map edge, then pan and zoom. Preview follows its true location; no clipping.
3. Click a personal pin with several photos and long memories. Internal content scrolls; actions remain visible.
4. Double-click to add a new pin near any edge. The separate *draft memory editor* should still remain contained.
5. Check Drop a memory hides when a preview is open and returns after closing.
6. Navigate My Map ↔ Time Capsule; open photos, edit memories, test backups, and confirm existing content persists.
7. Run `npm run build`.
