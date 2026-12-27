# Campus Capsule — M1 preview

**A map-first, mobile-friendly campus memory diary.** Working title; Western University pilot.

This milestone is intentionally a **working foundation**, not the complete MVP. It starts directly on the map; no onboarding gate or demo memories. The map is the homepage, while **Time Capsule** is a separate memory-first tab.

## Run in VS Code

1. Install [Node.js 22 LTS](https://nodejs.org/en/download) if needed.
2. Open this folder (`campus-capsule-m1`) in VS Code.
3. In the VS Code terminal:

   ```bash
   npm install
   npm run dev
   ```

4. Visit the **Local** URL printed by Vite (usually http://localhost:5173/).
5. To check production compilation, run `npm run build`.

Requires an internet connection to load live map tiles and Google Fonts. The map uses OpenFreeMap's keyless public map styles. The current prototype does not need a cloud account or API key.

## Things to test

- The site loads **directly to Western's map** with the My Map tab active.
- Switch between **My memories** and **Explore** map filters.
- Tap a known building pin to open a **popup anchored to the marker**.
- Choose **+ Add memory**; write a short note and optionally choose the date the memory happened.
- Confirm the building pin becomes a heart. Tap it and choose **View memories** for the full entry.
- Select **Drop a memory**, then tap anywhere to make your own place (or long-press on the map; on desktop, right-click also works).
- Name that custom place and save a note. The special pin should appear immediately.
- Switch to **Time Capsule**; memories should appear as a chronological, memory-focused collection with location as secondary metadata.
- Reload the browser: memories and custom places should persist in **IndexedDB** on the same browser/profile.
- Edit/delete one entry through the place sheet.
- Resize your browser or use mobile emulation: map and capsules should remain usable.

**Data caveat:** clearing your site's browser storage, using a private window, or changing devices can lose these local memories. This is not yet suitable as a long-term personal archive. Cloud backups and export are scheduled for later milestones.

## Scope now vs next

| In this package (M1 foundation) | Later milestones |
| --- | --- |
| Interactive Western map, bounded around campus | Final landmark curation and richer place filters |
| 16 seeded real campus landmarks | Remaining Western landmarks / coverage review |
| Custom pin placement (tap/long-press/right-click) | Drag-to-adjust pin locations |
| Attached marker popups | More expressive, photo-led pin previews |
| Text memories + optional event date | Photo upload and multiple-photo gallery |
| Local IndexedDB storage | Data export, optional Supabase backup |
| Separate Time Capsule tab | More sophisticated scrapbook layout |
| Edit/delete memories | First/last visit metadata and in-app walking routes |

## Notes for future development

- The first 16 place coordinates are in `src/lib/places.ts`; most are from [Western's Facilities Management building inventory](https://www.uwo.ca/fm/client_services/building_info.html). University College uses the coordinate on its Wikipedia page because the university directory's coordinate is inconsistent with the mapped building; Weldon uses OpenStreetMap-derived Mapcarta coordinates.
- The database and domain types are in `src/lib/db.ts` and `src/lib/types.ts`. The schema already separates places from memories so one place can hold many memories.
- The map uses [MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/) and [OpenFreeMap](https://openfreemap.org/). Public OpenFreeMap is free/keyless as documented by its operator, but has no SLA. Always preserve map attribution.
- For early user testing, copy personal memories elsewhere: IndexedDB is local, not a five-year guarantee.
- We haven't implemented walking directions yet. Navigation will be an **in-app route layer** in a later milestone, not an automatic exit to Google Maps.
- M1 does not yet contain the PWA manifest or offline support; those come in launch/polish.

## Brand direction

Warm ivory, lively coral, powder-blue accents, butter-yellow highlights, deep ink typography. Friendly DM Sans for navigation, expressive Fraunces for writing. Nostalgic **and alive**, without burying the map in decorations.
