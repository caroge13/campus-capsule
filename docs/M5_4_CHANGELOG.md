# M5.4 — UX Completion (Dec 2026)

**Purpose:** Fix high-friction issues and clearly separate community campus discovery from private student wishlists ahead of the M5.5 signature capsule redesign.

## Product decisions

- `Places to Go` = broad suggested campus destinations; `Places I Want to Visit` = user's private personal star list. Existing `explorePlaces` IndexedDB table still stores the starred list; the name changes **only in the UI**, preserving previous data/backups.
- Keep featured landmark and personal memory status separate from category (`Campus spot`, `Parking lot`, `Campus eatery`, `Bus stop`). Custom pins never require category input.
- Starred pins use cobalt with ★, regardless of how they were saved; official featured destinations use light coral unless starred. Pin collisions hide low-priority markers at low zoom without deleting places.
- No full-screen onboarding. On first visit, three small map hints appear. Skippable and replayable.
- No unchecked walking maneuvers by default. Highlight map geometry and time/distance; use route service in low-volume prototype only.
- No fabricated feedback destination: configure `VITE_FEEDBACK_URL` for real submission; otherwise transparently offer clipboard copy.

## Preserved / deferred

- M5.3's capsule remains unchanged until the fully new magnetic time capsule concept in M5.5.
- Catalog stays uncurated for now. Survey + student-community evidence should inform final shortlist. All named campus features remain accessible even when not suggested.
- Friend group maps, social sharing, voice transcription, short videos, multi-campus and graduation retrospectives remain on roadmap.

## Validation

- Source-level TypeScript/TSX syntax checks and CSS parsing; isolated responsive layout checks.
- Full package build is not possible here without npm registry access; `npm run build` must be run locally.
