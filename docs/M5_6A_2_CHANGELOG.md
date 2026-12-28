# Campus Capsule · M5.6A.2 — Map and navigation polish

**Base:** M5.6A.1 (the MapLibre drifting-pin hotfix). The user confirmed that the hotfix worked locally before this pass. M5.6B magnetic scrapbook art direction remains next, unchanged.

## What's changed

1. **Floating navigation:** replace the fixed full-width bottom footer with a two-button floating dock. The map now extends to the bottom of the viewport. A separate, clearly labelled “Drop a memory” action remains accessible and is moved out of the dock's way on narrow screens. The guided walkthrough focuses on the new dock.
2. **Exclusive discovery modes:** `MapMode` is now `'memories' | 'explore' | 'wishlist'`. Clicking Explore Campus or Want to Visit activates exactly one of them; clicking an active mode exits it. Other pins are visually smaller and less opaque in a focused mode (their click targets stay full-size), while selected pins stay legible. Choosing a wishlist destination collapses the list but retains wishlist emphasis; tap **Show list** to reopen.
3. **Expandable lists with bounded height:** Explore and Wishlist panels have fixed-height *limits* proportional to viewport height, stable headings, and independently scrolling rows; smaller phones use shorter panels. Lists don't extend indefinitely over the map.
4. **No numbered pin clusters:** removed the “N places here” badges and chooser. At wide zooms, pins are decluttered; zoom beyond ~17.15 brings back individual nearby pins with small, stable fan-outs when physical coordinates overlap. Each pin selects its own location. **Never transform/reposition `.capsule-marker-anchor` itself.** Only the inner button receives the fan-out translation, preserving the M5.6A.1 fix.
5. **Middlesex/Grad Club:** The Grad Club is in Middlesex College. The building remains available to search/tap, and preexisting saved memories/wishlist records remain usable, but its redundant unstarred default pin and generic Explore suggestion are omitted. The Grad Club pin remains.
6. **More reliable named places:** Taylor Library and Beryl Ivey Garden are bundled as stable, locally available map places with approximate map coordinates. Ordinary discovered secondary places also get pins in Explore mode; at detailed zoom, they're independently reachable. Persisted basemap labels can still take precedence so earlier saved location IDs remain recognizable. Distinct custom pins with identical/default names are no longer deduped away merely for being close together. Featured-name matching covers older label-derived IDs. The suggested discovery list is *not* the same thing as the entire named map layer.
7. **Popup title styling:** selected-place star remains visually plain (including while selected), aligned alongside the place title. The popup close X is plain, without the buttery circle background. Full place sheets receive the same plain-star treatment.
8. **Wishlist rows:** one right-aligned filled star per row, no separate X delete. Unstarring removes the place from the wishlist and displays a subtle inline **Undo** for 6.5 seconds. Undo re-adds the place unless it's already visited; neither action deletes the underlying place or any memories.
9. **Legend moved:** the three-status pin key now lives in **About Campus Capsule** (top-right info button), not inside the Explore list.

## Data and compatibility

- No new packages, database schema revisions, migrations, resets, or automatic deletes of memories/photos/visits.
- Existing visit-only and memory saves still transactionally clear the user's star for the exact saved ID.
- This patch doesn't modify `CapsuleReveal.tsx` or the existing memory scrapbook. M5.6B is separate.
- All incoming local memories/legacy named-place IDs should be tested in the user's actual browser because locations can share names but have different historical IDs.

## Sources for fixed locations

- Western University Grad Club directions: https://www.uwogradclub.ca/directions (Middlesex College Room 19).
- Western Libraries: https://www.lib.uwo.ca/accessibility/physicalspaces.html (Taylor Library in Natural Sciences Centre).
- Western Sustainability: https://sustainability.uwo.ca/campus/green-space/explore-the-core.html (Beryl Ivey Garden between UC and Lawson Hall).
- OSM-based approximate reference points: https://mapcarta.com/W505871904 (Beryl garden) and https://commons.wikimedia.org/wiki/File:Allyn_and_Betty_Taylor_Library.jpg (Taylor Library vicinity).

## Local validation checklist

- Confirm M5.6A.1 geographic anchors remain stable after pan, pinch and zoom. Especially test same-location pin fan-out.
- From My Map, try Explore → Want to visit → Explore; only the current mode should remain emphasized. Tap current mode to exit to neutral.
- Confirm the map, add-memory CTA and nav dock all remain usable on a narrow mobile viewport and the Time Capsule content doesn't get covered at the bottom.
- Expand both lists and scroll with the map stationary; select a wishlist item and reopen the collapsed list.
- Star 2 places; unstar 1 with the rightmost star, Undo in <6.5 sec, and wait >6.5 sec after another unstar to confirm Undo disappears. Check no photo/memory data changed.
- Open Cronyn's popup: plain star next to title and plain ×. Confirm the full place sheet star looks consistent.
- Zoom into Spoke/Wave and Grad Club areas: distinct tappable pins and no numbered clusters or shared-place chooser; test separately selected locations.
- Search Taylor Library and Beryl Ivey Garden offline; both should be available without the Overpass feed. The Grad Club should remain highlighted, with Middlesex College searchable but not a second default pin.
- Open About (info) and inspect the map legend; open Time Capsule and confirm memories and ZIP backups remain intact.

## Testing actually completed by assistant

- Source files parsed with the globally available TypeScript compiler's transpiler (20 TypeScript/TSX files; no syntax diagnostics).
- CSS selectors and source files reviewed, including the invariant that `.capsule-marker-anchor` remains exclusively MapLibre-positioned.
- `npm install` could not contact `registry.npmjs.org` in the assistant's container (`EAI_AGAIN`); no full Vite/React build or browser integration QA is claimed here. Run `npm run build` in your local VS Code environment and share any errors or screenshots.
