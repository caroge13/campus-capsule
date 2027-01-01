# Campus Capsule M6.1.8 — Stop-motion + unfurl continuity refinement

**Base:** M6.1.7. This is a focused animation-only refinement after reviewing the user's 7.7-second recording of the integrated reveal.

## Problems diagnosed in M6.1.7

1. **Tilting canister became a second canister:** `drawCanister()` first painted `closed-horizontal.png`, then faded `body-continuous.png` into the mouth area while separately fading in `lid-detachable.png`. This overpaint produced a temporary double/ghosted lid and the visual impression of a new slide replacing the old frame.
2. **The unfurl was late and clipped unevenly:** The coil began flattening while the camera was still moving, while the actual React scrapbook reveal was scheduled independently between 72% and 98.5% of the animation. Its clipping height was capped to roughly one viewport regardless of the actual journal height, producing a sharp handoff for larger journals.

## What M6.1.8 changes

- **One body, one lid, for every frame.** `body-continuous.png` is now painted for the entire opening without any blend between two capsule pictures. The lid is painted on top from frame zero and moved smoothly from its initial location. There is no art crossfade during tilt or opening.
- **Sequential physical timing.** The tilt finishes before unlatching starts, then the scroll extracts, the camera follows the same graphite roll, and the real scrapbook reveals. Duration is about **4.15 seconds**, deliberately prioritizing smoothness over rushing each action.
- **Roll reaches the scrapbook before reveal.** The graphite roll retains its cylindrical thickness during extraction, flattens during camera travel, and becomes a thin edge before the real board is uncovered.
- **Actual scrapbook clipping.** The live journal is still the only scrapbook; the revealing clip grows over the visible viewport and expands to the board's actual height at completion, preventing a visible last-frame jump. The canvas scroll fades at the end while the real board's permanent top edge stays put.
- **No data or feature changes.** All app, map, locations, sign-in, photo, magnet, memory, backup, and synchronization logic remains M6.1.7.

## Changed file

- `src/lib/capsuleMotion.ts`

Documentation and `PATCH_INSTALL.md` are updated. No new dependencies, database migration, or image assets.

## QA

- Reviewed the uploaded recording frame-by-frame to isolate the double-rendered lid and late sheet reveal.
- Passed TS transpilation of the updated renderer.
- Tested isolated renderer plus representative *live DOM* journal at desktop (1280×800) and mobile (390×844), including intermediate tilt/open/extraction/camera/unfurl progress positions; no console JavaScript errors.
- Verified the board's bounding box **does not change** when the canvas/DOM hands off to the final open state, at desktop and mobile widths.

**Not verified here:** full app `npm run build`, performance on the user's device, actual IndexedDB/photo-heavy journal, and live Supabase integration. This patch should be tested in the existing project before deployment.

## Local acceptance

1. Back up the current app's memories and commit the M6.1.7 code, then overlay the patch. Preserve `.env.local` and browser storage.
2. Run `npm run build`, `npm run dev`.
3. Open **Time Capsule → Replay opening** (resets to a closed capsule, waiting for your click).
4. Watch the tilt-to-lid moment: there should be **one capsule body and one lid** throughout, with no ghosting or photo replacement.
5. Watch the last second: the scroll should flatten as it reaches the top of the real fridge scrapbook, then the **actual** board should extend down without swapping in a new board at the end.
6. Check a journal with multiple photos, mobile, empty archive, reduced motion, memory edits, and My Map switching.
