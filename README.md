# Campus Capsule — M5.4.1

*Every place has a story.* A mobile-first, map-based memory diary and future time capsule for students at Western University. Built by Caroline Ge.

## Quick start

```bash
npm install
npm run dev
npm run build
```

Open the localhost URL printed by Vite. The app starts directly on the map. No login is required for the local prototype. Deploy to Vercel as a Vite app (`npm run build`, output `dist/`). A **public launch is not recommended yet**: see the production caveats below.

### Upgrade from M5.4

1. In your current Campus Capsule, open **Time Capsule → Backup & restore → Download backup** first.
2. Extract `campus-capsule-m5-4-1-patch.zip`; merge its **`src/`** and optionally **`docs/`** into the same project. `README.md` is refreshed and can replace the old one. You do *not* need to reinstall dependencies.
3. Keep the same local browser origin (for example `http://localhost:5173`, not a different port or `127.0.0.1`) to retain IndexedDB data.
4. Run `npm run dev` and `npm run build` and test below.

**No database version bump and no automatic data deletion.** Existing memories, photos, visited dates, pins and starred locations remain in IndexedDB `campus-capsule-v1` (v4).

## What's new in M5.4.1

- **Places to Go**: suggested campus exploration destinations. The source list remains broad temporarily; it will be curated with Reddit/student community research and survey feedback in a later pass. This count excludes personalized bookmarks.
- **Places I Want to Visit**: a distinct **star**-based personal list beside Explore. Star from the title row of any popup or full-place sheet, or from an Explore row; add an unlisted place through search. The list persists across refreshes and continues to be included in ZIP backups. Starred locations display a consistent **cobalt pin with a star**, including named locations that otherwise have no icon. A small confirmation fades from the place card after starring.
- **Three pin states**: beige/yellow unvisited places, coral checkmark visited places, and cobalt star for personal wishlist places. If both visited and starred, the visited checkmark wins while the saved star remains on the personal list until manually removed. All three states are still subject to zoom decluttering.
- **Featured pins** for King's University College, Huron University College, Brescia's historic main building, Lucy's, the Grad Club, The Spoke, The Wave and Cronyn Observatory. The Spoke and The Wave are on different floors of UCC; their coordinates approximate the shared building, not exact interior entrances. Others remain searchable and clickable as map labels.
- **Zoom decluttering** prioritizes starred places and memories; ordinary destinations become visible at closer zooms. Nearby lower-priority markers are hidden from the *map only*, never from search or lists.
- **Fixed walking directions panel**: separate header, independently scrolling content and footer; it now offers more room vertically and clicking any campus pin can select the route start; emphasized time, distance and walking-route geometry instead of inaccurate generic manoeuvres.
- **Visit-only check-in**: tick "Just checking this place off" to mark a place as visited without entering a memory. It is stored in the existing `placeVisits` table and backed up; it does not create a fake entry in the time capsule.
- **Three-step spotlight walkthrough** that highlights the relevant control, dims the rest of the screen, and places the hint next to the control. First-visit only, skippable, replayable via the info menu. State lives in a localStorage key independent of the memories database.
- **Subtle credits and feedback entry point**: a dedicated app info icon in the top-right map corner and a footer action in Time Capsule, with a link to Caroline's portfolio. Feedback accommodates missing-location suggestions.
- **Fixed cramped destination list**: proper flex constraints on row names and star controls, with more vertical room for exploration, starred locations and directions.
- **Map info** moved to a corner control. Visible linked OpenStreetMap/OpenMapTiles/OpenFreeMap credits remain in the lower map corner; the About menu also lists them.

## How to connect the feedback form

The in-app feedback menu supports both product feedback **and suggestions for missing/iconic campus places**. To enable actual submissions, provide a form URL in a project-root `.env.local`:

```dotenv
VITE_FEEDBACK_URL=https://your-feedback-form-url
```

Restart Vite. The menu then opens that real form. **Without the URL, the prototype offers a clearly labelled copy-to-clipboard fallback; it does not pretend to send the feedback to anyone.** For an eventual public launch, set the variable in Vercel's environment settings and provide a form that accepts both categories. Do not put secrets in `VITE_*` variables; Vite exposes them to users.

## Architecture

- **React + TypeScript + Vite** frontend; CSS styles in `src/styles.css`, `m5-2.css` (design system), `m5-3.css` (existing capsule and discovery), `m5-4.css` (refined UX), `m5-4-1.css` (spotlight/visit and state polish).
- **MapLibre GL JS** using OpenFreeMap tiles. Geographic markers use MapLibre positioning; CSS affects only marker appearance. Nearby pin decluttering runs on zoom/map movement.
- **Dexie / IndexedDB** for memories, photo Blobs, custom/secondary places, first/last visit dates and personal starred locations. No cloud sync. `src/lib/db.ts` declares v1→v4 additive migrations.
- **Backup ZIP** with JSON manifest and individual photos; safe merge and explicit replace. Browser quota still applies, especially to large photo collections.
- **Campus catalogue**: permanent starter list in `src/lib/explorationCatalog.ts`, optional OpenStreetMap/Overpass lookup with a 7-day local cache, and named map labels. All are prototype data sources, not a verified exhaustive inventory.
- **Walking routing**: Valhalla public demo endpoint (OpenStreetMap pedestrian data), for low-volume local testing only. The UI shows a highlighted route and estimates; directions and accessibility are not verified.

## Local QA checklist

1. Check a place near the edge of the map, open its preview, and verify it fits on-screen.
2. Star **Weldon** from its preview and **The Spoke** from Explore; check both in **Want to visit**, with cobalt star pins. Remove a star and verify its marker returns to its normal state.
3. Search an unlisted spot, choose to add it, tap its map coordinates, and confirm it appears in the personal list after a refresh.
4. Switch Explore and zoom far out/in. Personal pins remain prioritised; known places are still searchable when a lower-priority marker is hidden.
5. Check featured coral markers for King's, Huron, Brescia, The Spoke, The Wave, Grad Club, Lucy's and Cronyn.
6. Open walking directions, choose a map start, scroll, and check header/footer never move.
7. Open a new browser profile. The first-visit walkthrough should be skippable and replayable from the info menu; opening always starts on the map.
8. Check the visit-only checkbox: the text box disables, a visit can be saved without writing, it counts toward exploration and is absent from the Time Capsule feed.
9. Export a backup and restore it in another browser profile; verify stars, memories, images and visit dates.
10. Run `npm run build` locally.

## Known limitations and next steps

- **M5.5**: replace the current small, paper-like capsule with the approved **larger, dimensional coral cylinder with detachable brass ends**, made of flexible rolled magnetic material. It must visibly become a vertically unfolding magnetic memory board with fridge-inspired magnets, postcards and photos; the M5.3 animation is **not** the final design.
- **M5.6**: full unslop, responsive/a11y and performance audit.
- **Post-survey exploration curation**: reduce the ~131 suggested places based on relevance and Western student responses. Preserve all named locations as *searchable/clickable* independently of the curated list. Consider location-specific suggested activities such as Spoke trivia, supported by source attribution and information-date disclaimers.
- **Later features**: optional accounts/cloud backups, private **friend-group maps** and sharing (with privacy safeguards), voice-to-text memory entries, short videos, more Canadian universities, graduation retrospective, and photo-based nostalgia recaps.
- **Public rollout prerequisites**: reliable hosted routing with appropriate terms; a verified *static* Western POI catalogue instead of depending on the public Overpass endpoint; accessible route validation; privacy/security and storage review; linked feedback submission; PWA installation/testing.

## References for location review

- [Western facilities building inventory](https://www.uwo.ca/fm/client_services/building_info.html)
- [The Spoke official location — UCC Room 105](https://www.the-spoke.ca/)
- [The Wave official location — UCC Room 295](https://www.the-wave.ca/)
- [Cronyn Observatory visit information](https://cronyn.uwo.ca/visit-the-observatory/)
- [Western campus dining guide](https://www.uwo.ca/se/thrive/blog/2025/campus-eats-your-guide-to-delicious-food-spots-at-western.html)

*Campus Capsule is an independent personal project, not an official Western University application.*

## M5.4.1 additional QA

1. In the memory editor, check **Just checking this place off**. The note box and photo picker should disable. Save with an optional visit date; the location should gain a coral checkmark, count toward exploration and **not** create a Time Capsule entry.
2. Export and restore a ZIP containing a visit-only check-in. It should retain its visited state; M4 and previous M5 backups should still import.
3. For a place both visited and starred, verify the map displays a coral check while it remains in **Places I Want to Visit**. Remove its star and confirm the check remains.
4. With Walking Directions → Pick on map, click **a real destination pin**, not just empty map space. The pin coordinates should become the route start.
5. Test the spotlight walkthrough in an incognito browser: search bar → Drop a memory → Time Capsule tab, with the rest of the screen dimmed.
6. Test short-height phones and large viewports for overlap and focus issues.

*Note: location suggestions and the magnetic capsule overhaul are still slated for later milestones.*
