# Campus Capsule — M0 product specification

Status: **Accepted direction / working product name** (Dec 26, 2026)

## North star

**Campus Capsule is a personal map of places and the memories that happened there.** It becomes a time capsule of university life that is useful while still on campus and meaningful years later.

**One-line value proposition:** Your university years, one place at a time.

## Target users

University students, with a strong early testing opportunity among Western students approaching graduation. First university pilot: **Western University**. Add other large Canadian universities later; keep the domain model campus-agnostic.

## Information architecture — locked

- **Home is the live campus map.** No intro page, onboarding wall, or splash flow on each launch. At launch, land directly on **My Map**, like opening Google Maps.
- **Time Capsule is its own tab.** This is a vertically scrollable memory feed/gallery. Memories and their dates are primary; physical locations are secondary metadata, but each entry links back to its map pin.
- The map is **balanced but memory-heavy**: user memories are visually dominant, while curated campus landmarks remain visible for exploration.
- Explore is an **in-map mode/filter**, not a separate destination. It emphasizes unvisited campus landmarks and exploration progress.
- Users can tap a pinned memory on My Map to get a **small popup attached to that specific pin**. The popup shows the place, a memory excerpt/count, and actions to open the full set of memories for that place or add a new memory.
- The full place view is a **bottom sheet on phones**, side drawer on desktop. It shows all logged memories at the location.
- A location can have **unlimited memories**.

## Two classes of pins — locked and central to differentiation

1. **Curated campus landmark:** Known Western landmark, shared directory, counts toward the finite campus exploration denominator when at least one note is saved.
2. **Custom personal pin:** Anywhere on campus (stairs, bench, patch of grass, entrance). Created with a long press or the accessible **Drop a memory → tap** flow. Does *not* affect the landmark exploration denominator.

Important: custom pins are a first-class experience, not a special submenu hidden behind landmarks. Allow arbitrary placement without geocoding.

## Design direction — locked as intent, mutable as design tokens

- **Sentimental but alive.** Editorial-clean, approachable, bubbly, organized, with restrained scrapbook character.
- Mix soft nostalgia with playful student energy. Absolutely **not** an old-fashioned dusty sage/rose palette.
- Working palette: lively coral (`#EF715A`), warm ivory (`#FFFBF5`), sky blue (`#80C6DD`), honey/butter (`#F9C75A`), deep blue-ink (`#273646`). Tune after real-device testing.
- DM Sans for UI clarity + Fraunces for the personal written-memory moments. Serif is an accent, not the entire interface.
- **Marker strategy C:** small distinct pins normally; selected pins open an attached, attractive preview. No permanently scattered huge photo thumbnails across the map.
- **Time Capsule strategy C:** chronological memory cards with a subtle journal/scrapbook feel; photo-led cards later but clear hierarchy even without photos.
- **Graduation future feature B:** a personalized retrospective recap of the user's university years. Out of scope for MVP but memory timestamps and location links should make it possible later.

## User flows

### Launch → map

Open app → **My Map is visible immediately**, focused on Western → search/filter/explore or select a pin. A subtle prompt in the empty state is fine; no forced onboarding.

### Record at a landmark

Tap curated landmark marker → attached popup → Add memory → note required; optional event date and (in M2) photos → save → heart pin appears or strengthens → tap again to see logged memories.

### Record at an arbitrary place

Long-press the campus map or tap **Drop a memory** then tap a location → name the personal spot (optional) → note required → save → unique personal memory pin is visible and editable.

### Revisit by place

Tap a heart marker → anchored popup shows most recent excerpt → **View memories** → place sheet showing all memories for that location, with edit/delete.

### Revisit chronologically

Tap **Time Capsule** tab → see memory-led cards ordered by event date (falling back to saved date), optional photos in the future → tap location label → go back to the corresponding pin on the map.

### Explore

Tap **Explore** in map filter → highlights curated landmarks not yet visited → tap location → later milestone will show in-app walking route → save a note after visiting → progress updates. The visit signal is a memory note, even a short one.

## Data design

- `Campus`: stable campus ID, initial center, map bounds. One seeded campus in M1.
- `Place`: stable ID, campus ID (added when multi-campus support starts), coordinates, name, kind (`landmark` vs `custom`), optional category.
- `Memory`: stable ID, place ID, freeform text, optional event date, eventual photo references, created and updated timestamps.
- First/last visits: derive from known event dates where possible; **allow explicit manual dates** in later milestones so an unknown memory date doesn't invent a first visit.
- Mark visited when a memory exists for a curated landmark; custom pins are excluded from exploration denominator.
- Store private memory data locally during prototype. Add export and eventually cloud backup for long-term reliability.

## Functional priority and milestone scope

1. **M1 Map shell**: live Western map, landmark coordinates, custom pins, anchored previews, separate Time Capsule; first basic memory entry is implemented to make the interactions testable.
2. **M2 Memories**: photo upload/management, improved note input, first/last visit logic, richer chronological scrapbook cards, robustness of editing.
3. **M3 Exploration**: fuller landmark set, visited/unvisited filters, in-app walking route, location permissions/fallbacks.
4. **M4 Persistence**: local export/import, data integrity, storage limits, backups; decide when to add Supabase.
5. **M5 Visual polish**: map styling, icon/brand refinement, animation and responsive QA, keyboard and accessibility improvements.
6. **M6 Ship**: PWA manifest/install flow, icons, Vercel, test across browsers/devices, privacy information.
7. **M7 Public-ready**: private accounts/cloud sync, graduation recap, friend-circle design exploration (with permissions and privacy requirements).

## Explicit non-goals for M1

- No accounts, friends, leaderboards, public memories, video, voice input, or AI summaries.
- No navigation routing yet: M3 will aim for in-app pedestrian route rendering rather than an automatic jump into another maps app.
- No polished photo galleries yet: M2.
- No promises of safe five-year preservation until cloud backup or robust user-export is present.
- No compulsory user onboarding; any optional tips appear in context on the live map.

## Collaboration process

ChatGPT provides small scoped VS Code-ready milestone packages or precise patches, commands, tests, and trade-offs; user runs locally, shares screenshots/feedback, and we iterate before calling a milestone complete. No dependency on Cursor.


## M1.2 refinements accepted (Dec 27, 2026)

- On both predefined and custom pins, popups open to the **side** (prefer the side with more room), visually connected to but not covering the exact point.
- Users may create custom pins by **desktop double-click**, **mobile long-press**, or the explicit Drop a Memory button.
- An entry's optional remembered date supports year (`YYYY`), month (`YYYY-MM`), or exact day (`YYYY-MM-DD`) without requiring fabricated precision.
- The homepage default is the **memory-led map**, no redundant "My Memories" map filter. **Explore campus** is a single toggle to emphasize unvisited landmarks. `x/16 explored` shows in this mode only, but a saved memory at any curated location counts in any mode.

## M3A structural-UX addendum (Dec 27, 2026)

- Record at any visible named campus POI/building label without requiring a feature-pin icon; select a named label to open the same place preview. The three place kinds are `landmark`, `secondary`, and `custom`.
- Newly placed custom pins must show a temporary marker and **geographically attached editor** on desktop; on mobile use a compact bottom sheet preserving pin visibility. Double-click, long-press, and explicit placement all share the same flow.
- A pin preview may contain multiple vertically scrolling memory summaries, newest **logged** first, with a label for the newest one. Full place viewer keeps its header and Add Memory action fixed while scrolling memories.
- The Time Capsule browsing mode will use an animated capsule-to-**vertical** scrapbook scroll in M5; remove numbered memory cards immediately.
- Revised milestones: **M3A** interaction foundations → **M3B** exploration, visits and walking routes → **M4** persistence/backups → **M5** signature capsule animation and visual polish → **M6** deploy/PWA.
