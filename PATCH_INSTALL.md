# Campus Capsule M5.7.1 — strict curated-pin hotfix

**Full-source ZIP.** Apply on top of M5.7 in the same VS Code workflow.

1. Back up your memories in the app first (Backup & restore → Export ZIP) and optionally create a Git commit.
2. Extract this ZIP into your **existing project root** (the directory with `package.json`). Replace existing source files when prompted. Do **not** add an extra nested `campus-capsule-m5-7-1` folder.
3. In VS Code, run `npm run dev` and reload the app. Your local IndexedDB is unchanged by the code update.
4. Test the Western map at several zoom levels: a single Lucy's pin, one pin per residence, and **no** bus stop, parking lot, hospital Subway, or APPS International House POI pins.
5. Test Explore (54 curated places), search, suggested activities, and a custom memory pin. At close zoom, overlapping UCC/Spoke/Wave/McKellar/Mustang Lounge pins should remain separately selectable.
6. Run `npm run build` in your local environment before updating your Vercel deployment.

## Exactly what “54” means

The map has **54 editorial predefined places** (each has exactly one app pin object). Users' own explicitly created custom pins can still appear in addition to these 54. Existing photos, memories, visits, backup files and wishlist records are not deleted or migrated. Previously saved uncurated, automatically discovered POIs remain in local storage for data safety, but they no longer render as default map pins or curated search results. Non-curated legacy wishlist records are retained in storage, but hidden from the visible wishlist since they have no map pin; these may still exist in an exported backup.

The base map still shows roads, building geometry, walking paths and normal geographic labels; it no longer renders its own `poi` icon/text layers. Thus there are no duplicate visual entries for Lucy's or the residence names, and bus stops/parking lots/shops don't appear as map attractions.

## Changes from M5.7

- Disabled `MapCanvas`'s `idle`-driven OpenStreetMap label-to-Place pipeline and temporary uncurated POI clicking.
- Hid OpenFreeMap Liberty's `poi` symbol layers at `style.load` (all three rank classes + transit); kept map geography and road/path labels intact.
- Whitelisted the only automatic map places to the 54 permanent curated IDs. Personal custom pins continue working.
- Removed unused forced-label presentation and associated MapCanvas/App callbacks.
- Retained old non-curated saved records for backup and historic memory context, without automatically pinning them.

No visual overhaul, navigation control changes, activity data edits, capsule changes, database schema changes or data deletion.

## Verification scope

Confirmed 54 unique predefined IDs including 12 residences, no duplicate IDs, TypeScript/TSX transpilation diagnostics = 0, and code-level presence/absence checks for dynamic discovery and basemap layer filtering. A complete browser test / Vite build cannot be run in this offline environment without installed npm dependencies, so run `npm run build` locally and report any residual visual clutter with a screenshot.
