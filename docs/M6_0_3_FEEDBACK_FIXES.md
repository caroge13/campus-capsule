# Campus Capsule M6.0.3 — feedback polish

**Base:** M6.0.2 Google-only sign-in; no auth provider changes, Supabase migrations, or new npm dependencies.

## Delivered
1. **Compact Explore panel:** narrowed the max vertical size, capped it more aggressively on phones/short screens, and left just the inner list scrollable. The main navigation remains visible.
2. **Return to campus overview:** opening a destination from Explore or Want to Visit zooms in as before; dismissing its map preview or full detail sheet now animates back to the original campus framing. Ordinary marker selections, search results and free map pans do not reset.
3. **Collapsible Wishlist:** a header chevron collapses the list, leaving the wishlist map mode active. A small “Show list” control restores it. The primary Want to Visit toggle turns the mode off without first reopening the list.
4. **Welcome focus:** removed automatic button focus on load/page changes; keyboard focus indicators still appear on keyboard navigation.
5. **Account-specific tutorial:** guests use the original browser-local completion key; Google accounts use a user-id-specific key and save completion to Supabase Auth user metadata to persist across devices. A new Google account receives its own introduction even if the browser previously finished the guest tutorial.
6. **Switch to guest:** a one-shot session marker skips the redundant second welcome screen after Supabase sign-out and storage-scope reload. The marker is consumed once per module load; it is safe with React StrictMode's double mount.
7. **Map credits:** kept the already-present, visible bottom-right map attribution with provider links; removed its duplicate from About.
8. **Clare Hall:** corrected the `clare-hall` catalogue coordinates to approximately 43.002885, -81.284430 in the former Brescia grounds. Its stable ID, category, memories and count remain untouched. The third-party map pin is approximate; visually QA against campus mapping before final launch.
9. **Magnet/tape:** each memory paper card uses a magnet without the extra tape overlay. The magnet assignment is deterministic over stable memory IDs, using all eight available magnets before repeating (for ≤8 memories, no duplicates). The header's tape remains since it has no magnet.
10. **Capsule top text:** removed the random slogan/prelude while opening and modestly reduced unused top spacing. Full capsule mechanism design remains **M6.1**.
11. **Welcome page turn:** replaced the circular reveal with an actual left-hinged CSS `rotateY()` turn, restrained edge shading and a small temporary top-right corner flick. Reduced-motion users skip animation.
12. **Date input font:** date precision `<select>` controls now explicitly use DM Sans like the rest of the app.

## QA before Vercel deployment
- Export a guest/account backup first; preserve `.env` and browser storage.
- `npm run build` and `npm run dev` in local VS Code after extracting M6.0.3 patch over **M6.0.2**.
- On narrow phone and desktop, open Explore with 51+ places: panel stays clear of bottom nav; inner list scrolls; collapsing works.
- Open a place from Explore → zoom → close `×` → overview. Repeat from Wishlist (both preview and full sheet). Manually pan, select ordinary pin → close should NOT recenter.
- On the same browser, close guest tutorial → sign into a new Google user → tutorial appears; close it → another browser signed into same user should NOT play it again after Supabase update succeeds. Replay from About still works.
- While Google is signed in, on welcome choose “Use guest mode instead” → guest map appears directly; data remain separated.
- Check 3D page turn at desktop/mobile in real app (0%, ~25%, ~50%, ~75%, 100%), including iOS Safari and reduced motion. This visual change is **not claimed** to be integrated-browser-tested here.
- In Time Capsule with 1–8 memories, magnets are unique and paper is no longer held by both magnet and tape. Replay opening, verify no random top slogan, photos and visits unaffected.
- Confirm map attribution links are usable and only visible at bottom right, date selects use consistent font, Clare pin is at former Brescia, curated catalogue remains 54.

## Verification limits
- TypeScript parser/transpilation and CSS parsing run on modified files. Dependency-aware `npm run build` could **not** run in this environment because npm dependency installation timed out / dependencies unavailable. Actual React/MapLibre/Supabase and browser animation QA must be completed in local VS Code/browser; don't treat these as passed automatically.
