# Campus Capsule M6.1.7 — same illustrated capsule + live scrapbook unfurl

Baseline: M6.1.6. This patch addresses the creator's recorded M6.1.6 opening (screen recording, Dec 30, 2026).

## Two root problems fixed

1. **A second capsule appeared as the lid opened.** The M6.1.6 renderer crossfaded *the entire* illustrated canister from `closed-horizontal.png` to `open-body.png`. Those illustrations differed in proportions, material rendering, and lettering. In M6.1.7, the same closed illustration remains rigid throughout the tilt. A carefully derived companion piece repaints **only the opening/cap area**; the separate brass lid peels away. There is no full-body illustration replacement. Files: `public/art/m617/body-continuous.png` and `lid-detachable.png`.
2. **A fake scrapbook unfurled, then the real fridge scrapbook abruptly replaced it.** M6.1.6 rendered a sample cardboard header, sample cards, and sample magnet/photo drawings on canvas, then hid that whole canvas when React mounted the real journal. Now the **real React scrapbook is mounted from the beginning** (inert/non-interactive until opening finishes). During the same animation, the canvas rolls out the graphite edge while a pixel-based clip reveals the actual journal directly beneath it. Its full width/top location is used as the canvas roll's final camera target. At completion only the canvas coil fades, leaving the *same* journal DOM in place. The entire journal is never redrawn from samples or swapped in.

## Technical changes

- `src/components/CapsuleReveal.tsx`: keeps the real scrapbook rendered but hidden/inert before opening; supplies its bounding element to the canvas controller; drives opacity and clipping for that existing DOM; preserves replay-to-closed, first-open localStorage logic, and reduced-motion behavior. Avoids a one-frame fade on completion.
- `src/lib/capsuleMotion.ts`: same three-dimensional timeline and 3.35-second duration. The canvas is now transparent over the actual DOM journal; the roll camera settles onto the real board's coordinates/width. Removes prototype sample-note/photo/magnet rendering entirely. Uses a consistent enamel body and a detachable lid cropped from its original illustration.
- `src/m6-1-5.css`: adds phase-specific z-index and clipping so the live journal can reveal without replacing its geometry. Closed state remains non-interactive and invisible; open state uses the same normal board layout.
- `public/art/m617/*.png`: two additional transparent pieces derived from M6.1.6's illustrated closed/open capsules. All other existing assets stay in place.

## Unchanged

Map and locations, accounts/authentication, Supabase, IndexedDB and photos, backup/restore, memory components, existing magnets and journal layout, mobile handling, first-open flag, and replay state machine. No new npm packages or database migrations.

## QA completed in authoring environment

- Video inspection of the 6.47s recording at multiple timestamps to identify each original jump.
- Browser rendering at desktop **1280 × 800** and mobile **390 × 844**, with real DOM-shaped sample journal content; sampled 10 opening timestamps and the completed open state. No JavaScript page errors.
- On the final frames, the same DOM paper and cards extend progressively beneath the animated graphite coil, then remain unchanged when the display switches to the open class.
- TSX/TS syntax compilation and CSS parser checks passed.

**Not fully verified here:** `npm run build`, Supabase/auth and a real Vite/React run with actual saved data. Dependencies are not installed in the authoring container. The local build/browser test is required before deployment. The fixture uses illustrative content while exercising the actual layout classes and motion renderer.

## Local acceptance test

1. Make a Backup & restore export and keep your working M6.1.6 files in version control.
2. Apply the M6.1.7 patch at the project root (overwrite matches only; do not remove `.env.local` or site storage).
3. Run `npm run build` and `npm run dev`.
4. Open Time Capsule, choose **Replay opening**, then manually press **Open my capsule**.
5. Watch the exact original problem moments: the body/lettering must stay the same while the end lid removes; the *actual memory header and saved cards* must become visible as the graphite sheet reveals, without a second paper board arriving at the end.
6. Test a sparse and photo-heavy scrapbook on desktop and mobile, plus returning tabs, account/guest isolation, and Replay returning to the static closed state.
