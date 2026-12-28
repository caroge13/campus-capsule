# Campus Capsule M5.6B.1 — scrapbook realism refinement + map finishing retained

December 28, 2026 · Continues the working M5.6B source. No new packages or IndexedDB changes.

## Visual / motion direction

The user's two reference images supplied the art direction: (1) glossy coral enamel, brass caps, flexible graphite and magnetically held photographs; (2) Postcard Pop's energetic, photo-forward scrapbook rhythm with the restraint of Field Notes. This is an **original SVG asset treatment**, not an embedding of the inspirational images. `CapsuleReveal.tsx` permanently mounts the content inside the magnetic sheet directly below the top roll. The cylinder's end caps detach, the rolled sheet extends, and the cylinder thins to a small curled lip. Motion phases are state-driven CSS transitions; no canvas/webGL or new dependency.

- Full timing: unlatch at 170ms, unfurl at 460ms, open at 1480ms.
- Quick timing after initial browser-tab session: 80/260/760ms.
- Replay and reduced-motion paths are retained. Skip was removed intentionally to keep the reveal concise rather than user-managed. Full animation is marked seen in the same `sessionStorage` key used before M5.6B.
- Scrapbook layout shifted toward a real collage system: taped paper header, more tactile paper cards, polaroid treatment for single photos, and film-strip treatment for multi-photo memories. Actual photo thumbnails remain clickable in `MemoryPhotos`, and no magnet covers text or main image content. Magnets remain independent original silhouettes.
- Stable FNV-1a ID hash maps each memory to one of twenty SVGs in `src/lib/magnets.ts`. New additions include goose, ferris wheel, horse, bowtie pasta, and bagel.

## Map final pass

1. Wishlist unstar button moved before place name (left), preserving 6.5s Undo.
2. `MapCanvas` marker list no longer depends on selecting a previously hidden secondary place; selection changes visual state only. Named tile-label discovery is separate from Explore eligibility. Zoom- and priority-based decluttering still applies; at close zoom, individual pins spiderfy when their positions overlap. An unsaved, newly clicked map label doesn't spawn a surprise marker. Exact marker anchor geographic transforms remain controlled by MapLibre.
3. Built-in named POIs added: **McIntosh Art Gallery**, `43.0096205, -81.2733177` (Western Facilities Management [building listing](https://www.uwo.ca/fm/client_services/building_info.html)); **Jane’s Courtyard**, `43.01083, -81.27241` (OpenStreetMap way 555604065, [Mapcarta details](https://mapcarta.com/W555604065); Western [Green Campus Tour](https://storymaps.arcgis.com/stories/cdd093627e344a3080602b7b6ebe679a) independently confirms location within Biological & Geological Sciences Building). These are map-reference points, **not accessibility/navigation entrypoints**. Source-derived coordinates were checked in December 2026.
4. Removed the red connector pseudo-element from custom desktop draft editor. This does not alter the pin's lat/lng or walking route geometry.
5. While a full place reader is open, its map preview is dimmed/disabled and under the reader overlay, instead of competing for foreground.
6. Bottom-right navigation controls moved above Drop a memory, bottom gesture hint hidden, map attribution stays visible and unobscured. MapLibre attribution and credits are preserved.

## Manual QA requested

### Desktop
- [ ] Clean M5.6A.2 → M5.6B update without changing local browser origin. Run `npm run build`.
- [ ] Map: location pins already visible before clicked (not created by clicking); pick McIntosh, Jane’s, Taylor, Beryl Ivey and Grad Club. Zoom to 17.5–19 to separate crowded pins. Pan; no drifting.
- [ ] Search for Middlesex; it remains searchable, but its default marker doesn't compete with the Grad Club.
- [ ] Explore/Want to Visit remain mutually exclusive. Unrelated pins fade. Wishlist star is left aligned; Undo works.
- [ ] Custom pin at an arbitrary path: exact location, popup and draft editor without red connector. Create memory, refresh, confirm.
- [ ] Place full reader: map preview fades *behind* reader. Close and reopen; map remains usable.
- [ ] Map attribution, floating nav, zoom buttons, Drop a memory do not overlap.
- [ ] First capsule opening, subsequent quicker opening, and Replay. Watch actual motion; confirm the shorter reveal feels dramatic enough without a Skip control.
- [ ] Add 0-photo and 1–8 photo memories; gallery, edits, long text, multiple card heights all work.
- [ ] Export backup and reload to same origin, or test a disposable browser profile: restore does not change existing memory magnets.

### Narrow mobile and accessibility
- [ ] 320px, 390px, 430px widths, short viewport and tablet landscape. No clipped cards, detached lids or offscreen buttons.
- [ ] Touch scrolling in scrapbook and map; long-press creates custom pin; sidebar full reader overlays popup.
- [ ] `prefers-reduced-motion` shows board immediately with no hidden content.
- [ ] Keyboard focus navigates photo galleries, memory actions and capsule replay; contrast remains readable.

## QA honestly completed by assistant

- Node/TypeScript parser: `App.tsx`, `MapCanvas.tsx`, `CapsuleReveal.tsx`, `magnets.ts`, `explorationCatalog.ts`, `main.tsx` — no syntactic diagnostics.
- Python `xml.etree` parsed the refreshed SVG asset set successfully.
- `tinycss2` successfully parsed new M5.6B stylesheet with zero stylesheet token errors.
- Magnet art and barrel were rasterized for manual inspection.
- ZIP integrity and patch/full alignment tests required before delivery.
- **Not completed:** `npm run build` or browser animation interaction. Registry resolution failed and Chromium browser navigation was blocked in the assistant runtime. Please return with visual notes and any build errors; no acceptance is presumed.
