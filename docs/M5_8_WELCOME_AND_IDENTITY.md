# M5.8 — Campus Postcard identity + welcome screen

Baseline: **M5.7.1 confirmed passing by user**. This is a scoped visual / entry-flow milestone, not a location or data migration.

## What ships

- **Welcome postcard on every fresh page opening or refresh.** No session/localStorage flag suppresses it. The welcome screen does not reappear during Map ↔ Time Capsule tab switches; on the map, clicking the Campus Capsule title opens it again.
- **Two deliberate choices:** "Let's explore" (My Map) and "Peek at the time capsule" / "My time capsule · N" (Time Capsule). Counts come from current local IndexedDB reads, not fabricated account data.
- **Custom vector campus vignette**, coded in React SVG, inspired by soft storybook town maps. It is a decorative illustration, **not** a geographic or walking map; actual map content stays MapLibre.
- **Shared visual language:** warm cream, sage, muted coral, butter, paper borders, deep ink; softens/map buttons, card surfaces, navigation, and the surrounding Time Capsule stationery without changing their locations or actions.
- **Readable map masthead:** the title now sits on an opaque warm paper plaque with clearer contrast, an editorial eyebrow, and a home affordance.
- **Guest-data disclosure** on the welcome: memories currently live in this browser; backup is available. This is not an account implementation.
- **Accessibility:** one modal entry point with focus placed on the primary action and Tab wrapping among entry buttons; underlying map/nav are inert until entry; respects prefers-reduced-motion.
- **Mobile:** welcome layout reflows to one column, puts CTAs before illustration, and scrolls vertically for short screens.

## Explicitly unchanged / scheduled later

- The **54 uniquely curated predefined places**, all suggested activities, personal custom pins, memory schema and backup ZIP, wishlist/visited semantics, maps, routes, and M5.6B.2 controls remain unchanged.
- Time Capsule object choreography (vertical tilt, open lid, extraction), glossy roller/metal overhaul, redundant tape, unique magnet distribution and extended animation: **M6.1**.
- Full basemap color/pin-visibility changes, mobile map layout stabilization, default zoom: **M6.0**. M5.8 changes chrome colors but **not MapLibre marker anchors or map tiles**.
- Auth & cloud sync / sign-in vs guest: **M5.9**. The welcome copy will need updating then to distinguish authenticated from guest storage.
- README rewrite/favicons/stylesheet refactor: **M6.2**.

## Design intent

A nostalgic campus **postcard, not a second Google Maps screen**. Art should be quietly delightful; the interface remains useful. This is the first implementation of a visual direction, intentionally ready for user critique after screenshots from the actual Vite app.

## Regression checklist for local VS Code

1. Export Backup ZIP before updating. Extract full source over existing root (do not change origin).
2. Launch `npm run dev`: welcome screen appears before the map; 54-place number is visible.
3. Choose **Let's explore**: existing 54 handpicked map pins, Explore / Want to visit, photo memories, and custom pins all work. No unexpected map location pins.
4. First-time tutorial begins **after** entry, not behind the welcome; returning visitors do not see the tutorial again.
5. Switch Map ↔ Time Capsule: the welcome **does not** appear on every tab switch. Enter capsule from welcome and verify opening + replay still run as before (existing M5.6C.1 mechanics).
6. Refresh/reopen the web page: welcome reappears. Click map title: welcome reopens without erasing map zoom or stored data.
7. Test iPhone/narrow viewport: entry buttons readable and tappable; illustration can scroll; no sideways scrolling.
8. Test keyboard: initial focus on primary CTA; Tab cycles through buttons; buttons work with Enter/Space. Reduced-motion OS setting skips welcome fade.
9. Run `npm run build` locally before Vercel deployment.

## Verification already performed in this package

- TSX/TS parsing via global TypeScript `transpileModule`: zero syntax diagnostics for changed/new modules.
- CSS parsed by tinycss2 with zero errors.
- Static-art-directed welcome preview rendered through Playwright/Chromium `set_content()` at 1440×900, 390×844 and 320×700: no horizontal overflow. These are **standalone layout previews**, not screenshots of the entire React + MapLibre app.
- M5.7.1 files were byte-compared: only `src/App.tsx`, `src/main.tsx`, new `src/components/WelcomeScreen.tsx`, and new `src/m5-8.css` differ (plus docs).
- Full Vite build / end-to-end React integration not run because npm packages could not be installed in this restricted environment. Local `npm run build` remains required.
