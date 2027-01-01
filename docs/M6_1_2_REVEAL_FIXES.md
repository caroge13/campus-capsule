# Campus Capsule M6.1.2 — Time Capsule reveal correction

**Base:** The previous M6.1 / M6.1.1 Time Capsule on top of the user-verified M6.0.3 map + authentication experience. This is a presentation-only change; there are no database migrations or new assets.

## User feedback addressed

1. **Lower placement:** The closed keepsake is shifted down into the middle/lower-middle of the desktop viewport, with a responsive position on phones.
2. **Distinctive Open CTA:** The original neutral rounded UI button is replaced by a coral-enamel/brass inset button with a raised brass arrow seal.
3. **Centered engraving:** The Campus Capsule label is now mathematically centered in the canister body, including when upright.
4. **No exposed sandworm-like roll:** The long graphite cylinder and conspicuous target/spiral at its end have been removed. A short fabric roll comes out, followed by a flat sheet that opens downward.
5. **Remove intrinsic-height stall:** Previous versions animated `grid-template-rows: 0fr → 1fr` on the *entire populated journal*. This could be slow or stuttery as the number of memories increased. M6.1.2 does **not animate the real journal's height**. It animates a bounded graphite sheet using transform/opacity and reveals the fully laid-out journal immediately afterward. The opening now uses **one CSS timeline** rather than several React state changes.
6. **Replay means return, not autoplay:** Clicking **Replay opening** returns to the fully closed upright capsule and **Open my capsule** button. Nothing moves until the user presses Open again.

## Technical boundaries

Modified files:
- `src/components/CapsuleReveal.tsx` — static closed → single opening phase → open; reset semantics unchanged from accepted feedback but made explicit; stable timed reveal
- `src/m6-1.css` — updated layout, visual materials and phase keyframes; no full-memory-height interpolation
- `PATCH_INSTALL.md` and this document

Preserved:
- First-open behavior stays per browser identity (`campus-capsule.time-capsule-opened.m6-1:<identity>`).
- Returning visitors normally see the scrapbook instantly.
- All diary content stays mounted, and is inert/hidden until open.
- Reduced-motion preferences bypass the animation.
- Map, named places, markers, pins, walking navigation, account sign-in, Supabase, IndexedDB, photo storage, magnets, and backup are unchanged.

## Local QA

Authoring environment: TSX transpilation check passed, CSS parsing passed, and an **isolated Chromium HTML fixture** was used to inspect closed, extracted, unfurling, opened, mobile and replay reset states. The fixture does not test the live React mount or browser storage.

**Not verified here:** Full `npm run build` / integrated application run (package installation unavailable in this environment), memory-heavy animation performance on the user's own hardware, and cloud sync. Please validate the patch in local VS Code before deploying.

## Test checklist

1. Back up the current Time Capsule using **Backup & restore**. Preserve `.env.local` and browser site data.
2. Apply the patch over M6.1.1 (or take the updated full source), run `npm run build` and `npm run dev`.
3. From the opened scrapbook, press **Replay opening** and confirm the page stays on a **static, upright, closed** keepsake until you press **Open my capsule**.
4. Watch the full tilt / lid / extraction / sheet reveal. There should be no large spiral-ended black cylinder or long blank/grey expansion pause.
5. Verify your real memories, photo lightbox, edit/delete controls and backup still work, including on a phone width and with many memories.
6. Return to My Map and back. The first-open animation should not repeat unless explicitly replayed.

## Retest first-time behavior without clearing memories

To clear *only* the Time Capsule opening seen flags in the browser console:

```js
Object.keys(localStorage)
  .filter(key => key.startsWith('campus-capsule.time-capsule-opened.m6-1:'))
  .forEach(key => localStorage.removeItem(key));
```

Reload the app and revisit Time Capsule. Do not clear IndexedDB or all website storage.
