# M5.7 — Curated Explore + optional activity ideas

Based on M5.6C.1; the deployed Vercel site remains a private-test release.

## User decisions

- Curated places rather than automatic Overpass Explore recommendations.
- All 12 residences, Mustang Lounge, and all other user-approved destinations; **exclude** Kent Walk and Alumni River Walk.
- Suggestions are optional and are not separately tracked as activities. Students can log experiences as memories.
- Copy is friendly and natural—between a tourism brochure and a tip from an older student.

## Implementation

- Static Explore catalogue: **54 places** with stable IDs; no Overpass catalogue fetch.
- **41 optional suggestions for 34 places**; no filler at residences.
- Activity teaser inside map pin preview and full list in View place.
- New curated destinations appear as map pins at appropriate zoom; focus from Explore list zooms in to reveal closely spaced destinations.
- Basemap label discovery, searching, personal wishlist, and custom pin placement remain supported.
- No IndexedDB schema changes; no destructive data manipulation.
- More descriptive category labels (e.g. Residence, Library) in place details.
- Time Capsule animation, Map nav design, and other future milestone tasks untouched.

## Testing / limits

- Passed TS/TSX syntax parsing and catalogue assertions (unique IDs, no orphan activity IDs, 12 residences, campus bounds).
- npm dependencies unavailable offline; full Vite build/browser QA **not run**. User should run `npm run build` locally.
- Indoor venues, grouped buildings, outdoor landmarks and some residence positions still require planned visual coordinate review.
