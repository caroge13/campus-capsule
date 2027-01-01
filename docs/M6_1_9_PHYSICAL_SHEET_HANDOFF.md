# Campus Capsule M6.1.9 — Physical scroll-to-scrapbook handoff

**Base:** User-tested M6.1.8. This is a focused Time Capsule animation refinement. No database migration, new dependencies, auth changes, map changes, or new artwork required.

## Changes, mapped to the user's three observations

### 1. Closed composition: capsule ↔ Open button

- Added desktop separation between the capsule's actual illustrated lower edge and the button (roughly 50–60px in a typical desktop viewport).
- Positioned the closed capsule/button pairing as one vertically balanced composition. The mobile layout retains its own responsive spacing rather than inheriting a desktop pixel offset.
- Kept the same approved button and capsule artwork.

### 2. Lid seated on the capsule mouth

- The capsule and its lettering still use only `body-continuous.png` for every frame.
- In the closed pose, the body sprite's already-painted front rim is occluded under the separate lid, rather than protruding past it. As the lid moves, a canvas-local clipping window progressively exposes that *same* brass mouth and the recessed dark interior.
- Adjusted the lid's initial alignment so it visually seals the case without swapping the capsule sprite. Extraction still uses the existing aperture occlusion and retains dark negative space around the emerging graphite roll.

### 3. One visible graphite roll that becomes the **live** scrapbook

**Previous architecture:** a canvas roll was gradually faded out while a separately clipped DOM journal appeared. The layout also changed from `position:absolute` to `position:relative` on the final frame, and the stage clipped the lower visible part before expanding.

**M6.1.9 architecture:**

1. The **same illustrated roll PNG** is tracked on canvas during tilt, extraction, and the camera move.
2. Once the roll reaches the measured top edge of the already-mounted live scrapbook, an identically sized image of that **exact PNG** is drawn as the journal's DOM top lip. A short cross-layer handoff occurs while both occupy the same position/width/thickness.
3. The DOM lip continues to shrink from a rounded coil into a thin graphite top edge; it is never removed after the journal appears.
4. The existing **live** scrapbook sheet extends down from that lip, with its content revealed through a soft trailing mask. No sample scrapbook is rendered, and no canvas-to-card-image replacement occurs.
5. The board/journal remains positioned **absolutely at the exact same coordinates** during closed, opening, and open. A measured stage spacer creates the necessary normal scrolling height for long journals without relocating the board.
6. During opening, the stage is tall enough to show all of the current viewport, preventing the former cutoff-and-pop near the last frame. The final stage expands to the journal's actual height only after playback finishes.

Animation duration and capsule camera choreography remain ~4.15 seconds.

## Changed files

- `src/lib/capsuleMotion.ts` — lid mouth occlusion, matched roll/DOM edge geometry, fixed-size reveal window tied to visible viewport rather than memory count.
- `src/components/CapsuleReveal.tsx` — persistent live journal, pixel-synchronized DOM curl, masked sheet reveal, measured stage height, replay cleanup.
- `src/m6-1-5.css` — closed composition, shared roll-edge, stationary journal, consistent stage layout in each phase and reduced motion.
- This document and `PATCH_INSTALL.md`.

## Preserved features

M6.0.3 baseline functionality (map, curated 54 locations, pin interactions, places to visit, Google-only auth, guest mode, Supabase/IndexedDB sync, backup, photos and magnets), the M6.1.4/6.1.6 generated artwork, and M6.1.8 tilt/extraction/camera choreography.

**Replay** still returns to the static closed capsule and waits for the next deliberate Open click. The browser-local per-identity first-open flag remains unchanged.

## Validation performed

- Modified TSX and motion TS transpile without syntax errors.
- CSS parsed without top-level syntax errors.
- Rendered an embedded Chromium fixture at **1280×800 and 390×844**, checking closed, tilt, lid, extraction, camera alignment, early/late unfurl, and the final board handoff. No page errors in the fixture.
- Verified the same board top position and width before/after the final handoff on both sizes; separate `cc-m615__roll-edge` matches the final flattened canvas roll's image/width/thickness.
- Checked illustrative **0, 2, 8, and 40-card journals** for height-independent visible reveal and post-open scroll height; no fixture errors.
- Full integrated Vite build **not run** here: dependencies are unavailable in the authoring environment. Browser checks use a fixture that imports the actual animation code/CSS and representative DOM content, not the running React/Supabase app.

## Local testing / acceptance

1. Export **Backup & restore** before installation. Apply the patch over **M6.1.8** while preserving `.env.local` and site data. Run `npm run build` and `npm run dev`.
2. Open Time Capsule, press **Replay opening** to return to the *static* closed capsule. Verify the lid conceals the rim and the capsule/button gap is improved.
3. Click **Open my capsule**. Slow down the recording around the lid release: one capsule body, one lid, dark recessed mouth.
4. Watch the last 20%: the same graphite roll should align with the existing fridge board, stay visible as a shrinking top curl, and the live sheet should extend below it. No sudden replacement or bottom cutoff.
5. Check mobile, a zero-memory archive, and a photo-heavy/long archive. The board must remain scrollable when fully open, and photo lightbox, memory editing, and backup must still function.
6. Check reduced-motion preference and that Replay returns to a closed, clickable state instead of auto-playing.

This is a **local test build**, not an approved launch milestone until verified on the user's device.
