# M6.0 — Paper-corner reveal, safer account sync, warmer campus map

**Base:** M5.9. **Package:** replacement patch + full source. No existing data schema or curated-place ID changes.

## The changes

### Welcome transition
- Replaced the huge polygon/shadow overlay with a **curved, top-right-first paper reveal**. An independent, strictly small corner fold fades out early; the full sheet never becomes a detached triangle.
- Consistent ~940ms transition, overlay unmounted ~980ms. Reduced-motion enters instantly.
- Clicking the map's brand still reopens the welcome. An account-dialog sign-in action now opens the actual email form directly, and focus moves to the email field.

### Supabase and data safety
- Retains real Supabase email magic-link sign-in, isolated guest vs per-user IndexedDB stores, encrypted-in-transit private ZIP archive storage, RLS and the version-checking RPC introduced in M5.9. (Cloud archives are **not end-to-end encrypted**.)
- Auth state changes from another browser tab reload into the correct IndexedDB scope; no merging without explicit guest import.
- Closing/reopening during unsent offline edits no longer initially mislabels those edits as synced. Pending changes are visible in Account & sync.
- Sign out attempts to flush changes first; if not synced, the user can download an account backup before leaving the account.
- Remote downloads check for local edits made while the file was in flight, preventing an automatic overwrite; this becomes a conflict requiring a decision.
- In a conflict, the remote cloud copy can now be downloaded independently before intentionally replacing it with local data; overwrites still require confirmation and optimistic revision validation.
- Guest import is blocked while an active upload/conflict is in progress. Guest database remains intact.
- Focusing the browser triggers a cloud revision check, useful after changes on another device.

### Map + mobile
- Adjusted only background, building, park and water **fill layers** to be softer and greener; useful roads/labels are retained. Basemap POI layers remain hidden.
- Keeps exactly 54 hand-curated locations, separate close-zoom venue pins and custom user pins, plus existing visit/star semantics. No dynamic POIs. Other suggested activities and Time Capsule mechanics unchanged.
- Strengthened Campus Capsule wordmark contrast, softened stationery UI controls and panels; no control repositioning redesign.
- Initial camera fit now includes Ontario Hall, Clare Hall, north residences and the central campus; King's remains searchable via Explore and search rather than forcing the entire map to zoom out to satellite-campus scale.
- Mobile initial camera respects viewport and controls, reduced top-panel footprint and constrained Explore/wishlist heights. MapLibre resizes on container/orientation/page-show changes.
- A selected pin is now guaranteed visibility above ordinary collision culling, including clustered names. Geographic marker anchor transforms untouched.

## Supabase activation (must happen in your project)

1. In Supabase SQL Editor, run `supabase/setup.sql` **once**. It creates the private Storage bucket, RLS metadata, storage-folder policies and the `commit_capsule_archive` RPC. The file is idempotent for a normal initial setup.
2. Under Authentication: confirm Email provider is enabled and configure **URL Configuration**. Use your actual Vercel URL as Site URL; add `http://localhost:5173/**` and the exact production/preview origins you use to Redirect URLs. No fake example URLs will authenticate until whitelisted.
3. Your local `.env` already contains `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` per the handoff. **Keep it**. Set the same two *public* values separately in Vercel Project → Settings → Environment Variables, then redeploy. If you change local `.env`, restart the Vite dev server.
4. Never use Supabase `service_role`, `secret`, or database password as a frontend key. `.env` is excluded from these ZIPs. Never post its contents in chat or Git.
5. Test a genuine magic link in local dev and a deployed browser. A public/publishable key allows creating the client; **it does not automatically create your database policies, allow redirect origins, or guarantee email delivery.**

## Critical smoke test (manual, on the actual app)

- Before upgrading: Time Capsule → Backup & restore → **Export ZIP** (especially if data is only in this browser).
- Refresh at desktop 1440×900 and mobile 390×844 / 320×~620. Welcome stays centred; enter as guest and observe the real MapLibre map through the curved peel. Inspect roughly 25%, 50%, 75%. No giant sheets; at the end controls must work. Reduced-motion bypass should be instant.
- Map: 54 predefined locations and exactly 12 residences; check Ontario Hall without zooming far, 3 mutually-exclusive map modes, custom pins, pin status/colors, and clustered UCC/Spoke/Wave/McKellar/Mustang Lounge, Lucy's/Somerville, Grad Club/Middlesex. Ensure no bus stops/parking/Subway POI pins.
- Guest: existing memories, visits, dates, up to 8 photos/memory and ZIP export/restore persist. Do not clear site data while testing.
- Supabase: Sign in → link arrives → opening it returns to the correct account. Account & sync → create and edit a photo memory → see status **synced** → sign into same account on second browser → data appears there. Import guest only by pressing the specific button; sign out restores original guest view.
- Two devices: make conflicting edits offline, reconnect both. One should show a conflict; download local/cloud ZIPs before selecting a winner. Confirm that account A cannot access account B's archives in Storage/metadata.
- Finish with `npm run build` and a private Vercel smoke test before launch.

## Testing actually performed in the packaging environment

- The source was reviewed against the M5.9 full ZIP and user-supplied broken-frame screenshot.
- Browser **standalone** transition samples at 0%, 25%, 50%, 75%, and 100%, on 1440×900 and 390×844, show a curved reveal without giant detached triangles.
- CSS parsing, TypeScript syntax transpilation, ZIP integrity, SQL/source presence and catalogue-invariant checks are run during packaging.
- **Not verified here**: full Vite/TypeScript dependency-aware build or a live React/MapLibre viewport, Supabase project keys/config, actual email receipt, RLS, cross-browser cloud sync. This environment could not download npm dependencies and has no access to your local `.env` or Supabase dashboard. Please do the manual QA above before trusting it with irreplaceable memories.

## Out of scope

M6.1: redesigning the physical Time Capsule opening, magnets/tape, fridge collage. M6.2: asset/stylesheet cleanup, favicon/README/launch review, privacy policy and account deletion workflow, monitoring email quotas and long-term cloud ZIP retention.
