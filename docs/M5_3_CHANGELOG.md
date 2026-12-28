# Campus Capsule — M5.3

## What's new

### The Time Capsule experience
- Selecting Time Capsule plays an illustrated **dimensional cylinder opening**: two circular end lids separate, the middle surface transforms, and a vertical parchment scroll unfolds.
- The single-column mobile scrapbook and more expressive two-column desktop arrangement follow the Postcard Pop direction.
- Opening is skippable and automatically disabled for `prefers-reduced-motion`.
- No changes to the photo/memory records or the actual content of the scrapbook.

### Richer campus exploration
- Preserves the 16 original mapped landmarks and adds explicit map labels for **Huron University College**, **Brescia (Main Building)**, and **King's University College**.
- Adds **The Grad Club** (in Middlesex College) and **Lucy's Grab & Go** (in Somerville House) as notable explore destinations, while excluding ordinary eateries.
- The Explore list attempts to discover named places in a campus bounding area through public **OpenStreetMap Overpass data**, cached in localStorage for seven days. It also gathers eligible names from visible MapLibre text labels. If the request fails, built-in places and saved places still work.
- Named items are filtered to exclude roads, parking, bus stops, Fowler Kennedy sports medicine, ordinary eateries, and secondary King's/Huron/Brescia residences/buildings; Western residence halls remain eligible.
- Every place already has a searchable map card; the app adds only **three explicit affiliate label overlays** (no new giant markers).
- **To Explore** remains a nonmandatory personal bookmark: select any location's preview or detail sheet and use **Add to Places to Go**. It does not require saving a memory.
- From **Find somewhere on campus**, choose **Add [name] to Places to Go…**, tap a location on the map, and save a name. A custom pin/spot can therefore be bookmarked before any memory exists.
- Logging a memory at a named place still marks it visited. Merely bookmarking it does not.
- No categories to fill out when creating a custom place.

### UI cleanup
- Removes the red connector line for existing location previews entirely. Popups remain positioned beside selected places and continue following them as the map pans/zooms.
- The map remains the default tab and Time Capsule remains secondary.

### Data safety
- **IndexedDB version 4** adds one store, `explorePlaces`, preserving all existing memories, photos, visit dates, and custom pins.
- The portable ZIP backup format remains version 1. New archives optionally include `explorePlaces`; old M4/M5.1 ZIP files lacking the field are still supported.
- Merge restores missing bookmarks; replace restores the backup's bookmarks transactionally alongside the diary.
- No new npm dependencies. No cloud account or billing key is required for the prototype.

## Limitations / production decisions
1. Map tile labels vary by zoom and map style. The public Overpass API's coverage, availability, and fair-use limits mean this is **best-effort discovery**, not a guaranteed exhaustive, canonical inventory of Western campus buildings. Before inviting the university to use it, replace the live public lookup with a verified static dataset derived from Western's authoritative campus building directory and a regularly refreshed geospatial export.
2. Not every public map feature carries precise point-on-surface coordinates; search positions should be manually checked for important destinations. The three affiliate labels use OSM location points as an approximation of the main destination.
3. The capsule animation is a lightweight CSS/SVG-style illustration, not a physics simulation. Real device testing, particularly iOS Safari, is required before launch.
4. Large local backups remain subject to each device's browser and storage limits.

## Source notes
- Western official buildings directory: https://www.uwo.ca/about/visit/buildings.html
- Western Facilities inventory with locations: https://www.uwo.ca/fm/client_services/building_info.html
- Western integration of Brescia in 2024: https://news.westernu.ca/2024/05/western-welcomes-brescia/
- King's campus map: https://kings.uwo.ca/our-campus/campus-maps/
- Huron campus map: https://huronu.ca/contact/huron-campus-map/
- OpenStreetMap-derived positional references for affiliates: https://mapcarta.com/W126668336 ; https://mapcarta.com/W147379380 ; https://mapcarta.com/fr/W749108037
- The Grad Club, Middlesex College: https://www.uwogradclub.ca/directions
- Lucy's, Somerville House: https://www.uwo.ca/se/thrive/blog/2026/campus-eats-your-guide-to-delicious-food-spots-at-western.html
