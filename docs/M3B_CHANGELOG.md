# M3B — Campus exploration and pedestrian routes

## Product decisions retained
- My Map remains memory-first; Explore is a toggle, not another competing tab.
- **A curated landmark is explored when it has at least one saved memory** (regardless of mode); adding more entries does not change the landmark count. Custom pins and named secondary locations do not count against the 16-landmark denominator.
- First/last visit dates are **optional manually recorded metadata**, not fabricated from note timestamps or incomplete dates. Store year / year+month / exact day as precisely as remembered. Visits with no notes do not count as explored.
- Walking routes stay inside the map. This is a route overview with directions, not full turn-by-turn navigation or a guarantee of accessible pathways.

## Implementation
- Explore mode now contains a collapsible scrollable **Places to go** list of unvisited featured landmarks. Selecting a row focuses the map and opens the landmark preview.
- The place details viewer offers first and last visit date editing *after* a memory has been saved, with optional precision. Its header and Add Memory action remain fixed.
- Added IndexedDB v3 `placeVisits` table. All earlier tables remain intact; no destructive migration.
- Pin previews and full place details include **Walking directions**.
- Route panel allows **My location** (browser permission) or **Pick on map** (works from anywhere, especially while testing remotely). A real pedestrian route is requested from a Valhalla routing engine and rendered as a map-anchored blue polyline. Directions and distance/time appear in the panel. No route is drawn on failure.
- An active GPS route shows updated GPS position without hammering the routing service. **Update route** explicitly recalculates from the most recent GPS position. Geolocation stops when the route closes.

## Routing service conditions
- For local, low-volume prototyping, the default URL is the public Valhalla demonstration server: `https://valhalla1.openstreetmap.de`.
- The demo is rate-limited and its maintainers request developers contact them and identify clients before publishing apps that use it. **Do not deploy for broad usage on the public demo.** Before launching to Western students, use a contracted routing API or self-host and set the `VITE_VALHALLA_URL` variable to that instance. No key is required for the prototype.
- Routes rely on OpenStreetMap data. Pedestrian pathways, closures, private access and wheelchair access might not be fully represented. Use signage and personal judgement.

## Limitations
- IndexedDB local data is not backed up. M4 adds export/backup reliability.
- User's live GPS marker is updated only while directions are active and they opted into location access. Routes do not automatically reroute; the Update route button is deliberate.
- The route provider uses network access and may be unavailable or rate-limited; M3B provides a visible error and lets the user retry by changing starting points.
- M5 contains the cylinder → vertically unfurling scrapbook animation and full visual unslop pass.
