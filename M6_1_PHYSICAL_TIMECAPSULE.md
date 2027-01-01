# Campus Capsule M6.1.1 — Physical keepsake opening refinement

Baseline: **user-accepted M6.0.3**. This is a refinement pass on top of the earlier M6.1 concept attempt. No database/schema migrations, place-catalogue changes, auth changes, or new asset dependencies.

## What changed in the refinement

- **Larger, lower closed capsule.** The upright coral-and-brass keepsake now sits lower in the viewport and reads as the clear focal object instead of a small element floating near the top.
- **Replay now truly resets.** Clicking **Replay opening** returns the user to the fully closed keepsake with the **Open my capsule** button visible again. The replay does **not** auto-run.
- **Smoother choreography.** Phase timing has been tightened and partially overlapped so the sequence feels like one continuous motion instead of a set of pauses. Total reveal time is now approximately **2.4 seconds**.
- **Cleaner unfurl.** The oversized graphite roll has been reduced into a slimmer top roll so the sheet reveal reads as a magnetic scrapbook opening downward rather than a large worm-like tube.
- **GPU-friendly motion polish.** Added `will-change`/transform cleanup on the main animated objects to reduce perceived choppiness on normal hardware.

## Preserved behavior

- Upright coral-and-brass canister waits for **Open my capsule**.
- Canister tilts onto its side.
- Brass lid detaches and lifts clear.
- Graphite roll slides out of the canister.
- The interactive scrapbook reveals beneath the smaller top roll.
- Existing memories, photos, magnets, and backup/auth flows remain unchanged.
- First open is still stored per browser identity; returning visits still skip the intro by default.
- Reduced-motion preference still bypasses the animation.

## Implementation boundaries

Changed files in this refinement patch:
- `src/components/CapsuleReveal.tsx`
- `src/m6-1.css`
- `docs/M6_1_PHYSICAL_TIMECAPSULE.md`
- `PATCH_INSTALL.md`

Not changed: `MapCanvas.tsx`, the 54 curated place IDs, authentication/OAuth, backup/restore, Supabase, IndexedDB schemas, welcome-page animation, or map interactions.

UI-only opening flag in browser localStorage:

`campus-capsule.time-capsule-opened.m6-1:<identity>`

This does **not** store any memory content and does **not** sync across devices.

## QA status

Passed in authoring environment:
- TSX transpilation check for the modified `CapsuleReveal.tsx`
- CSS review for the refined `m6-1.css`
- Manual logic review of the replay/reset flow and reduced-motion path

**Not run here:** a full `npm run build` in the complete app, since dependency installation timed out in the authoring environment. Local VS Code build/testing remains the source of truth.

## Acceptance checklist in VS Code

1. Export **Backup & restore** from your current working project.
2. Apply the patch, then run `npm run build` and `npm run dev`.
3. Verify the closed capsule is visibly larger and lower on the page.
4. Press **Open my capsule** and check that the tilt, lid removal, extraction, and reveal feel continuous.
5. Press **Replay opening** and confirm it returns to the closed capsule with the **Open** button, waiting for another manual start.
6. Check Time Capsule with zero/few/many memories, and test mobile width as well.
7. Confirm no regressions on map behavior, sign-in, guest mode, or backup.

## How to force a fresh intro without touching memories

In that browser's DevTools Console:

```js
Object.keys(localStorage)
  .filter(key => key.startsWith('campus-capsule.time-capsule-opened.m6-1:'))
  .forEach(key => localStorage.removeItem(key));
```

This removes only the Time Capsule opening flags. It does not remove memories, photos, auth, or tutorial data.
