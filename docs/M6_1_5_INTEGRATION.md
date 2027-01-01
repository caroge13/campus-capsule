# Campus Capsule M6.1.5 — Integrated Time Capsule reveal

## Base and scope

Built on the last working **M6.1.2 application**, using the choreography-approved **M6.1.3.2 standalone motion prototype** and the approved **M6.1.4 visual art direction**. The rest of the application retains the user-tested M6.0.3 baseline.

This is the **first integration build for user testing**, not a claim that live journal handoff is approved yet.

## What changed

- The `CapsuleReveal.tsx` component now hosts the same single-scene animation renderer (`src/lib/capsuleMotion.ts`) used by the approved motion study. It does not animate the populated journal's intrinsic height or replace one scroll graphic with another during extraction.
- The physical brass aperture keeps a black interior visible and allows the graphite scroll to emerge through the near rim; front arcs are shown only above and below the scroll.
- The capsule camera-fades as it recedes. The sheet and roll are drawn as **one** continuously tracked canvas object throughout extraction, camera movement, and unfurling.
- The live scrapbook (`children`) is preserved and shown when the canvas opening completes. Its contents are the app's real memory cards, actual photos, dates, magnets and controls—not mock data. It remains fully interactive in React.
- The canvas includes illustrative paper/photo graphics **only during the opening**. Its final transition into the actual journal uses a short crossfade, which is the most important visual handoff to test with your own memories.
- Added `src/m6-1-5.css` for the new scene, scrapbook positioning and a quiet cream button. The older `m6-1.css` is no longer imported by `main.tsx`.
- Uses three small **generated-art-derived** surface-texture swatches from the M6.1.4 asset sheet (coral enamel, brushed brass, graphite weave), while the rest of the physical geometry stays separately animated. This prevents printed text, lid, and body being locked together in one flattening sprite.
- No external animation dependency or CDN is needed. The approved progress-driven choreography uses `requestAnimationFrame`, with the same duration and easing calculations as the standalone prototype's offline animation mode.

## Replay and accessibility

- New account/browser identity first open: a closed upright capsule with **Open my capsule**.
- Subsequent tab visits: live journal immediately, no forced replay.
- Clicking **Replay opening**: returns to a **static, closed capsule**; user must click Open again.
- `prefers-reduced-motion`: goes directly to the live scrapbook, with no required canvas motion.
- The real scrapbook is hidden from accessibility/navigation until the opening is complete, then becomes navigable. Scene canvas is decorative and screen-reader-hidden.
- On tab unmount, animation frame, resize observer and handlers are cleaned up.

## Changed code/files

- `src/components/CapsuleReveal.tsx` (replacement)
- `src/lib/capsuleMotion.ts` (new)
- `src/m6-1-5.css` (new)
- `src/App.tsx` (passes the real memory count for empty-vs-populated opening illustration)
- `src/main.tsx` (imports new stylesheet instead of obsolete M6.1 keyframes)
- `public/art/m615/{coral-enamel,brushed-brass,graphite-weave}.jpg` (new)
- `PATCH_INSTALL.md` and this document

## Not changed

No modifications to Supabase, Google sign-in, IndexedDB schemas, guest identity, photos, map pin geometry, map interactions, wishlist, curated 54 places, routing, welcome animation, backup, or journal card logic.

## Testing performed here

- Syntax transpile of modified TSX and motion renderer passed.
- Full 2D renderer executed via Chromium at desktop and mobile viewport sizes. Verified closed, extracted, camera, unfurled and open snapshots; no JavaScript page errors.
- Generated material images are local assets and were inspected.

### Not verified here

- **Full Vite/TypeScript build**: npm dependencies were not present in this environment and network package installation has timed out previously.
- Live React app end-to-end interactions, real Supabase auth, actual photos and memory persistence, and the exact real-data canvas-to-DOM visual crossfade are not verified. Please test in VS Code before deploy.

## Acceptance checks

1. Back up the current archive via **Backup & restore** and keep a copy of your current project directory.
2. Apply the patch over M6.1.2 or use the full-source alternative, retaining your own `.env.local`.
3. Run `npm run build` and `npm run dev`.
4. First/guest/account tab: capsule should be upright, center-weighted with understated Open button.
5. Click Open: follow the rim, scroll, camera, and unfurl to the actual scrapbook. Specifically watch **the last ~0.3 seconds**, when the actual header and your cards take over.
6. Click Replay: confirm fully static closed state until Open is clicked.
7. Confirm empty scrapbook, many photos, scrolling journal, edit memory, photo lightbox, backup, and map navigation.
8. Check desktop and mobile; enable reduced motion and verify direct journal access.
9. If returning directly into the journal, use Replay. Do not delete site storage to retest.

## Existing first-open localStorage flag

`campus-capsule.time-capsule-opened.m6-1:<identity>`

The flag is cosmetic and browser-local. No memory content is stored in it.
