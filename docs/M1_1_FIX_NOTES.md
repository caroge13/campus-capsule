# M1.1 marker anchoring fix

## Problem observed
- Hovering a pin displaced it enough to prevent clicking.
- Zooming / moving the map visibly separated pins from their geographic locations.

## Root cause and changes
- The original `MapCanvas.tsx` used the *same DOM element* for MapLibre's geographic positioning and the application pin's `transform: rotate(-45deg)` and CSS `scale` states. Those responsibilities can interfere.
- The outer `.capsule-marker-anchor` is now positioned only by MapLibre; the nested `.capsule-pin` is rotated only for visual decoration.
- The `.capsule-pin-hit` button provides a consistent 44×44 interaction target. Pins no longer scale on hover.
- Changing selection no longer removes/recreates the marker collection. The selected style changes in place.
- Removed `map.easeTo` from the pin popup flow to avoid moving the entire map just to open a memory.

## Verification
- Chromium DOM interaction smoke test: the outer anchor bounding box and computed transform stayed constant during hover; a simulated map transform moved the anchor by the exact expected delta; clicking the inner hit target succeeded.
- TypeScript syntactic transpilation passed for `MapCanvas.tsx`.
- Full dependency installation and runtime map integration were not verified here because npm registry DNS was unavailable. Run `npm install`, `npm run build`, and manual map checks in VS Code.

## User test checklist
1. Hover over a campus landmark: no position jump.
2. Click the same pin: anchored popup opens.
3. Scroll-wheel zoom in and out several times: pins stay attached to buildings.
4. Drag the map: pins and buildings move together.
5. Open a saved custom pin: its memory can be viewed.
6. Switch My Memories / Explore: pins remain selectable.
7. Test on a narrow/mobile layout if available.
