# M5.8.1 — Centred archive entry, explicit guest choice, page-peel transition

Baseline: **M5.8**, which was based on user-verified **M5.7.1**.

## Changes

- Replaced the two-column postcard landing layout with a **single centred archive cover**.
- Simplified to one small illustration, book-heart mark, title, one-line descriptor, and two actions.
- Removed redundant badges, labels, decorative captions and secondary Time Capsule entry button; the existing bottom navigation remains the way to enter Time Capsule after opening the map.
- **Continue as guest** enters the map with existing browser-only IndexedDB memory storage. No storage schema changes and no automatic clearing of older guest data.
- **Sign in** is a *transparent, non-operational account-information panel*, not a fake login or new identity system. No email is collected. The panel explains that authentication and cross-device sync require the M5.9 backend. Back / Continue as guest both work.
- Added an ~0.93s **3D left-edge page-peel** animation that reveals the mounted map underneath; ~1.04s before welcome overlay unmounts. Preference for reduced motion enters instantly.
- Existing map title button reopens the same cover. Welcome appears on every fresh navigation/refresh, not on Map ↔ Capsule tab switches.
- Keyboard focus moves to primary CTA; Tab cycles through the relevant visible buttons; underlying map is inert while overlay is present.

## Deliberate scope

Unchanged: 54 manually curated locations, curated suggestions, pin overlays/coordinates, map controls/navigation, existing memories, backup ZIP, Time Capsule visual mechanics, M5.8 shared map/capsule styling.

**Not implemented:** real account creation, email login, cloud storage/sync, guest-to-account migration. Those require production backend setup and careful storage partition/migration to avoid mixing accounts or losing memories. This M5.8.1 package does not represent sign-in as functional.

## Local QA after patch

1. Export current backup ZIP first; install patch into M5.8 root.
2. Reload: screen is vertically/horizontally centred; minimal art, title, two buttons; no former journey badges or large side artwork.
3. Choose **Sign in**: the explanation is legible, **Back** returns to the choices; no email is requested or stored.
4. Choose **Continue as guest**: the page peels from left and reveals the map; not a second reload and not a new URL. Map works normally afterward.
5. Test with OS **Reduce Motion** on: immediate entry without page peel.
6. Visit Time Capsule and verify original memories/photos still exist. Confirm backup/restore still available.
7. Refresh: welcome returns. Clicking map title returns to welcome. Switching map/capsule tabs doesn't.
8. Test 1440 desktop, ~390 mobile, ~320 narrow viewport, and short-height screen; scroll if needed, no horizontal overflow.
9. Run `npm run build` locally before deploying to Vercel.

## Verification in packaging environment

- Global TypeScript `transpileModule` syntax checks passed on changed TSX.
- CSS parsed by tinycss2 without syntax errors.
- Standalone HTML preview rendered via Chromium at 1440×900, 390×844 and 320×620, no horizontal overflow, entry buttons visible. Tested frame from mid-page-peel.
- This standalone render is not an end-to-end React/Vite/MapLibre browser test. Package dependencies were unavailable, so a complete Vite build remains required locally.
