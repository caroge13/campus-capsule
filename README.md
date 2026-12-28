# Campus Capsule · M5.6A.2

*Every place has a story.* A mobile-first map diary and future university time capsule, initially built around Western University. Independent project by Caroline Ge; not affiliated with Western.

Campus Capsule opens **directly to the map**. Students can tap campus buildings, drop their own pins, document memories with photos and flexible dates, explore places they've missed, and revisit their university years in a magnetic scrapbook.

## M5.6A.2 update (December 28, 2026)

**New:** floating navigation dock; exclusive Explore Campus/Want to Visit modes; focused pin emphasis; bounded independent-scroll panels; individual close-zoom pins (no numbered clusters); fixed bundled Taylor Library and Beryl Ivey Garden; redundant Middlesex College default pin suppressed while search remains; cleaner plain popup star and X; right-hand wishlist unstar with Undo; pin legend relocated to About. The confirmed M5.6A.1 geographical-marker fix is retained.

For upgrading from M5.6A.1, follow `PATCH_INSTALL.md` and see `docs/M5_6A_2_CHANGELOG.md`. No new dependencies or database changes. M5.6B capsule redesign has not been introduced here.

---

## Run locally

Requires a current Node.js LTS release (Node 20.19+ or 22.12+ for Vite 7).

```bash
npm install
npm run dev
npm run build
```

Use the localhost URL shown by Vite. Keep using the **same browser and origin**, such as `http://localhost:5173`, to preserve IndexedDB data. Changing the port or using `127.0.0.1` instead of `localhost` creates a different browser origin.

### Upgrade from M5.5

1. Before updating, open **Time Capsule → Backup & restore** and download a ZIP.
2. Extract `campus-capsule-m5-6a-patch.zip` and copy `src/` into your existing M5.5 project, replacing matching files. Copy `docs/` and this README if desired.
3. Run `npm run dev` and `npm run build`. No new npm dependencies.
4. Test the M5.6A scenarios below.

**No database migration or destructive data reset.** M5.6A keeps the IndexedDB v4 stores and existing photo/memory format. It deliberately **does** remove obsolete personal stars from places already visited, including those left over from earlier versions. That's the newly approved product behaviour, not accidental data loss.

## What's in M5.6A

### Connected visit → wishlist loop

- A place can be unvisited (beige pin), on **Places I Want to Visit** (cobalt star), or visited (coral checkmark).
- Recording a **memory** or completing a **visit-only check-in** automatically removes that place from the personal wishlist **within the same IndexedDB transaction** as saving the visit.
- A one-time, repeat-safe migration-free cleanup clears old stars from places with an existing memory or confirmed visit, including after backup restoration. An existing memory never creates a fake check-in record.
- Visit-only check-ins **do not appear** in the scrapbook. A short Undo control restores the previous visit record and star when safe; it also removes a new unsaved-story custom pin if undoing its only check-in.
- A new visit briefly animates the checkmark pin (reduced-motion safe).
- Visited places display a check rather than offering to star them again. The star control beside unvisited place titles is now plain, without a decorative circle.

### Explore campus

- **Suggested starting points** appear above the alphabetical full catalogue: Cronyn Observatory, The Spoke, University College, The Wave, Grad Club, King’s, Huron, and Brescia main buildings (when unvisited).
- These are *editorial examples*, **not a popularity ranking**. The eventual ~30–50-spot student-curated collection will be informed by the user survey and student-community research. The full current catalogue remains available for now.
- A compact three-pin legend explains unvisited, visited, and wishlist statuses.
- **Shared entrances / overlapping pins** (such as Grad Club/Middlesex College and The Spoke/The Wave) offer a small chooser so the lower-priority place is still selectable. Tapping a pin while choosing a walking route start still selects its actual coordinates immediately.
- The app still allows clicking named underlying map labels, even when they have no marker. Custom pins remain an essential feature.

### Onboarding and memories

- The optional **five-step spotlight walkthrough** covers search, Explore, the personal wishlist, custom pins, and Time Capsule. It is skippable, replayable in **About**, and never gates entry to the map. Existing users who dismissed the previous tour will not be surprised by an automatic replay.
- An undated memory's scrapbook card says **“Logged [date]”** rather than implying the recorded date is when the memory happened. Dated memories retain year/month/day precision exactly as entered.

### Capsule opening

- First visit to **Time Capsule in a browser tab session**: full M5.5 opening animation.
- Later tab switches during the session: a short version using the same physical object.
- **Replay opening** is available while viewing the scrapbook; **Skip** and `prefers-reduced-motion` still work.
- The random exterior line engraving has been removed. **The large asset-led capsule redesign and diverse illustrated magnet bank are intentionally reserved for M5.6B.** This is not a new 3D simulation.

## Existing functionality preserved

- **My Map:** curated and named secondary landmarks, user-placed pins, location-aware previews, multiple memories per place, searchable campus locations, and first/last visit dates with partial precision.
- **Memory editor:** short or long notes, up to 8 photo attachments per memory (stored locally), editing, gallery, or a visit-only check-in with no journal entry. On desktop, custom-pin entry is anchored beside the selected map location; on mobile it uses a bottom sheet.
- **Time Capsule:** illustrated coral-to-magnetic-board unfolding and a photo-forward chronological scrapbook, with editing and links back to the map. Visit-only check-ins never create memory cards.
- **Explore:** broad, best-effort suggested named destinations plus the separate personal **Places I Want to Visit** list.
- **Walking directions:** in-map pedestrian route, rough duration/distance, manual start (including clicking a pin) or GPS. Do not rely on it for accessibility or closed paths.
- **Backup/restore:** downloadable ZIP with manifest + actual photos; non-destructive merge by default and explicitly confirmed replace. Browser memory/storage constraints still apply, especially near the 2 GB prototype safety limit.
- **Feedback:** About menu provides feedback and campus-location-suggestion options and visible map-data credits.

### Configure feedback submissions

Set a real form URL in `.env.local`:

```dotenv
VITE_FEEDBACK_URL=https://your-form-link.example
```

Restart Vite. Without this URL the app **copies** feedback for manual submission; it does not pretend to send it. Never place secrets in a `VITE_*` environment variable.

## Architecture

| Layer | Implementation |
|---|---|
| Frontend | React 19, TypeScript, Vite 7 |
| Map | MapLibre GL JS, OpenFreeMap style + OpenStreetMap-derived map data |
| Styling | CSS tokens and successive milestone stylesheets (`src/m5-6a.css` overrides the necessary older styles) |
| Local storage | Dexie / IndexedDB (`campus-capsule-v1`, schema v4) |
| Personal stars | `explorePlaces` records, automatically removed when visited |
| Historical consistency | `src/lib/wishlist.ts` reconciles legacy visited + starred combinations |
| Photos | Stored as Blob records in IndexedDB, included in ZIP backups |
| Directions | Valhalla public pedestrian-routing demo for local low-volume testing only |
| Deployment target | Vercel static Vite output (`dist/`), not yet launch-ready |

The original IndexedDB database and prior backup formats remain compatible. The star cleanup can also run after restoring an older ZIP. **Backup exports now reflect the current wishlist**; a historical backup may still contain obsolete stars, but import reconciliation removes them.

## M5.6A acceptance checklist

1. Star an unvisited place in Explore, see it in **Want to visit**, then save a memory there. Confirm it becomes a coral checkmark and disappears from the personal list after refresh.
2. Star a second place, select **Just checking this place off**, and save. It should count as explored, automatically unstar, and **not** add a scrapbook memory.
3. Immediately click **Undo** on that visit-only check-in. Confirm the original star and visit state return. (Undo is time-limited.)
4. Open a diary containing an older place that was both visited and starred. Confirm the app automatically clears that stale star without deleting its memory or check-in.
5. In **Explore**, confirm **Suggested starting points** appear before the alphabetical catalogue; other named places remain available.
6. At **Grad Club / Middlesex College** or **Spoke / The Wave**, click the marker and select the intended destination from the nearby-place chooser. Confirm search and directions still work.
7. Open **About → Replay map walkthrough**. It should explain Explore and Want to Visit before moving to pins and Time Capsule.
8. Open Time Capsule for the first time in a browser tab, return to the map, and reopen it. The second opening should be quicker. Test **Replay opening** and **Skip animation**.
9. Check desktop and mobile layouts; reduce motion; open photos and edit an existing memory. Verify no data disappeared and no additional panels overflow the viewport.
10. Download a backup, run `npm run build`, and inspect any console errors.

## Known limitations / next milestones

**M5.6B — Magnetic capsule art direction:** stronger original illustrated assets (rather than more CSS gradients), realistic physical unfolding, content-aware scrapbook layouts, and a small bank of automatically assigned magnet illustrations such as letter tiles, campus pennants, coffee cups, a University College silhouette, and playful keepsakes. Investigate a polished 2.5D animation before considering a heavier 3D engine.

**Survey-informed campus shortlist:** reduce the current large, sometimes irrelevant directory-derived discovery list without removing the ability to record memories at any named location. Add verified suggested activities such as Spoke trivia, with discreet source/date notes and student feedback to support prioritization. Replace live public Overpass lookups with a vetted static campus POI catalogue.

**Future:** cloud sync and optional accounts, private friend-group maps and shared memories with privacy controls, voice-to-text, videos, additional Canadian campuses, graduation retrospectives, PWA/launch readiness. These remain out of scope for M5.6A.

Production dependencies: reliable commercial/approved route service, verified accessibility of destinations, data privacy/storage reviews, feedback submission form, and a sustainable campus-data source. **Do not advertise this as a production-ready public navigation service.**

### Reference starting points

- [Western University buildings](https://www.uwo.ca/fm/client_services/building_info.html)
- [The Spoke](https://www.the-spoke.ca/)
- [The Wave](https://www.the-wave.ca/)
- [Cronyn Observatory](https://cronyn.uwo.ca/visit-the-observatory/)
- [OpenStreetMap copyright](https://www.openstreetmap.org/copyright)
