# Campus Capsule M6.1 — Physical keepsake opening

Baseline: **user-accepted M6.0.3**. No database/schema migrations, place-catalogue changes, auth changes, or new asset dependencies.

## What changed

- Replaced the prior horizontal roll/cylinder stretch in `CapsuleReveal.tsx` with a deliberate stage sequence triggered by a real button:
  1. Upright coral-and-brass canister waits for **Open my capsule**.
  2. Canister physically tilts onto its side.
  3. Brass lid detaches and lifts clear of the mouth.
  4. A graphite magnetic roll slides out of the case.
  5. The camera handoff brings the same graphite texture into the live scrapbook, which unrolls downward.
  6. Interactive memories, photos, and magnets become available.
- The case and lid are real CSS shapes (not a distorted copy of the previous roller PNG); the graphite roll and board use the project's existing local photographic-metal texture. This means the sequence scales to phone widths without separate raster breakpoints.
- Refinement of graphite/brass contrast and paper shadows. Existing unique magnet allocation, photo formats, header tape, and memory-card behavior are unchanged.
- Full reveal is **first-open only for this browser's current identity**. A signed-in user has a separate local flag from another signed-in user and from guest mode. After a completed opening, returning to the tab is immediate. A **Replay opening** control starts the sequence again on demand.
- Reduced-motion preference bypasses animation, never hides the journal or blocks controls, and hides replay.
- Keyboard-accessible Open/replay controls and live-region status. Journal is inert while closed/animating, so keyboard focus cannot enter invisible cards.
- All phase timers cancel when component unmounts, including switching away mid-reveal.

## Implementation boundaries

Changed files: `src/components/CapsuleReveal.tsx`, new `src/m6-1.css`, one prop in `src/App.tsx`, one stylesheet import in `src/main.tsx`, this document, `PATCH_INSTALL.md`.

Not changed: `MapCanvas.tsx`, 54 manually curated place IDs, map marker transform logic, authentication/OAuth, backup/restore, Supabase, IndexedDB, memory/visit/photo schemas, welcome-page animation, or navigation styles.

UI-only opening flag in browser localStorage:

`campus-capsule.time-capsule-opened.m6-1:<identity>`

This does **not** hold any personal diary content, and does **not** sync across devices. A first-ever open on another browser may replay. An interrupted opening (navigation before completion) will display the unopened case again next time.

## QA status

Passed in authoring environment:
- Syntax transpilation of the modified TSX and TypeScript files.
- Parsing of the new CSS with zero top-level syntax errors.
- Isolated Chromium visual snapshots of closed, extracted, and open states, including 375px mobile. These previews were HTML fixtures, **not the real Vite application**.
- Manual scope review: new CSS selectors are Time Capsule-scoped; no MapLibre anchor styles.

**Not run here:** `npm run build` (dependency installation timed out), integrated browser animation in the running React app, real auth/cloud sync, and guest/photo persistence. User should verify locally before deploying. The phase choreography may benefit from on-device timing feedback.

## Acceptance checklist in VS Code

1. Before any upgrade, export **Backup & restore** from the existing Time Capsule and keep a copy somewhere safe. Do not clear site data/IndexedDB.
2. Apply the patch at your project root, then run `npm run build` and `npm run dev`. Existing `.env.local` should remain in place.
3. Use a test/new profile or clear **only the new UI opening flag** to see the initial upright case. Never clear all site data simply to retest the animation.
4. Click **Open my capsule**, watching the tilt, lid, roll, and unroll. The 4-stage movement should take ~3.8 seconds total.
5. Switch to My Map and back: Time Capsule should open immediately. **Replay opening** should animate again.
6. Verify zero-memory / a few memories / many memories; photo lightbox; edit a memory; navigate from a memory back to map; backup/restore.
7. Test at 375px mobile and short viewport height, plus `prefers-reduced-motion` accessibility setting. Verify the bottom nav is still reachable.
8. Test account A, guest mode, then account B in the same browser if convenient. The opening flag must not leak across those identities; all real content stays isolated by the existing archive architecture.
9. Confirm no regression on map pins, focus modes, welcome page turn, or Google-only login.

## How to force a fresh M6.1 intro without touching memories

In that browser's DevTools Console (if desired):

```js
Object.keys(localStorage)
  .filter(key => key.startsWith('campus-capsule.time-capsule-opened.m6-1:'))
  .forEach(key => localStorage.removeItem(key));
```

This removes *only* M6.1 cosmetic first-open flags, for all identities that used this browser. It does not remove the diary, photos, auth, or tutorial flags. Reload, then open Time Capsule.
