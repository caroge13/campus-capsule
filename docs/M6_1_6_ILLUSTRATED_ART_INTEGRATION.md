# Campus Capsule M6.1.6 — illustrated asset integration

**Base:** M6.1.5 (integrated continuous-scroll motion). This is a visual-layer update, not a new animation architecture.

## What is actually new

Six **independent, transparent illustrated assets** were generated and cropped into production-ready PNGs in `public/art/m616/`:

- `closed-capsule.png` — illustrated upright enamel/brass keepsake, centered lettering and integrated cap.
- `closed-horizontal.png` — exact rotated derivative of the closed illustration; used by the existing tilt timeline.
- `open-body.png` — illustrated enamel canister, brass edge, dark inner cavity, with no lid attached.
- `brass-lid.png` — illustrated, independently movable lid.
- `graphite-roll.png` — rolled graphite magnetic sheet, same image throughout extraction and unfurl.
- `coral-button.png` — simple illustrated enamel/brass button; real HTML button text remains accessible.
- `brass-ring.png` — separately generated illustrated rim, retained as a spare for future artwork refinement; the open-body illustration already contains its matching brass mouth, so the spare ring is intentionally not overlaid.

`src/lib/capsuleMotion.ts` now draws the full *actual illustrations* in the moving scene rather than layering small texture samples over procedural shapes. It crossfades the closed illustration to the open illustration as the lid releases, keeps the physical roll animation, and preserves the smooth fade into the same live scrapbook view. The older vector artwork exists as a resilient fallback if an image fails to load, not as the primary look.

The SVG/PNG sprites are art only. All scroll mechanics, canvas timeline, UI-only first-open localStorage flag, replay-to-closed behavior, live memory content, and reduced-motion handling remain unchanged.

## Visual checks performed

- Chromium isolated renderer, desktop 1200×850: sampled closed, tilt, extract, camera, and unfurl frames with the actual embedded PNGs.
- Chromium isolated renderer, mobile 390×840: same samples.
- No page JavaScript errors during those frame checks.
- Checked dark interior and removed a leftover procedural arc that was floating beyond the new illustrated brass mouth.
- Checked the real HTML Open-button placement and prevented a visible canvas letterbox/background rectangle on mobile.
- Transpilation/syntax checked updated TypeScript, and parsed updated CSS.

**Not completed:** integrated Vite build or a full React/browser end-to-end test with real data. In this environment, the full npm dependency installation previously timed out. Verify locally before deployment.

## Apply

1. Export a **Backup & restore** ZIP from your currently working Campus Capsule before updating.
2. Extract the M6.1.6 patch into your existing M6.1.5 project root and overwrite matching files. **Preserve `.env.local` and existing browser storage.**
3. Run `npm run build`, then `npm run dev`.
4. Use **Replay opening** to return to the static closed screen; click **Open my capsule** to test the new illustrations.
5. Verify the final journal and map interactions still work, including memories/photos, guest and signed-in data, and mobile.

No database migration, auth changes, or new npm dependencies.
