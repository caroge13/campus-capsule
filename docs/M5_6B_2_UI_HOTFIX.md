# M5.6B.2 — UI fixes ahead of photoreal capsule art direction

December 28, 2026 · Upgrade source: M5.6B.1. No dependency or IndexedDB schema changes.

## Changes

- **Explore Campus:** the star button now appears before the location name and direction arrow, with matching keyboard/tab order.
- **Places I Want to Visit:** fixed a legacy CSS selector targeting the first button in each row. After M5.6B moved the unstar button to the left, this selector incorrectly stretched it and left the location button with browser-default styling. The selector now targets `.cc-wishlist-open` specifically, with explicit button sizing and wrapping.
- **Time Capsule navigation:** removed the memory-count badge next to the Time Capsule button. The count remains inside the capsule header.
- **Map pins over the capsule:** gave the map and capsule panes explicit independent stacking contexts; when the map tab is inactive it is `visibility:hidden`, `opacity:0`, pointer-inert, and `aria-hidden`, while MapLibre remains mounted at full size to preserve camera position and avoid map resizes.
- **Art direction:** the previously approved short reveal, magnets, and current static artwork remain unchanged. Two photoreal material/collage **concept images** were generated in conversation for review. Do not flatten concept mockups into the app: the next art pass should produce original reusable textures and assets while keeping memory photos dynamic and user data private.

## Testing

- Chromium isolated HTML/CSS computed-style test passed at multiple viewport widths: wishlist stars are 36px, links have no native border, Explore stars precede place labels, and map markers are hidden in capsule mode, visible again in map mode.
- TSX syntax parsing and CSS parsing: see packaging verification notes.
- Full Vite `npm run build` not run in this environment: dependencies unavailable from the npm registry. Test locally.

## Recommended local checks

1. Export an in-app backup and keep the same localhost origin.
2. Select Explore Campus: stars left of names, arrow right, selection works.
3. Select Want to visit: stars left, location names readable, undo removal works; test long name such as Amit Chakma Engineering Building.
4. Open Time Capsule: no floating map pins across header, photos, or board. Return to map: pins return at correct coordinates without drifting.
5. Confirm no count on the Time Capsule dock, including after creating a memory.
6. After visual direction is approved, proceed to original realistic roller/board material assets and scrapbook elements, without changing data behavior or the unroll timing.
