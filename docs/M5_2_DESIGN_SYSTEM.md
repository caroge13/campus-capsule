# Campus Capsule — Design system v0.2

**Art direction:** Postcard Pop × Campus Field Notes, with **Postcard Pop's looser, photo-forward memory composition** winning over the more rigid field-notes arrangement. The identity should feel like *the years you were there* — alive, sociable, personal, and sentimental without looking old-fashioned.

**Product principle:** **My Map is the tool; My Time Capsule is the keepsake.** They share a consistent visual language but have different levels of expressiveness.

## 1. Design goals and guardrails

1. The user's photo and writing should dominate the experience; location metadata is supporting context in the Time Capsule.
2. The map stays recognizable as a map: legible place names, trustworthy geography, clear interactive affordances, and a small number of floating controls.
3. Scrapbook details have a *reason*: physical paper, a dated label, or a photo attached with tape. Avoid gratuitous stamps, badges, emojis, gradient text, and randomly rotated containers.
4. Do not manufacture precision: an event might be remembered only to a year or a month. The interface must preserve that uncertainty.
5. No prompts to categorize custom pins. Named places may be automatically classified as Parking lot, Bus stop, Campus eatery, or Campus spot; custom pins are Campus spot by default.
6. Map coordinates are sacred: CSS motion must never transform MapLibre's marker anchor or accidentally shift a pin.
7. All saved content stays inside the existing Dexie/IndexedDB stores. A design milestone should never reset memories or photos.

## 2. Colour tokens

Implemented in `src/m5-2.css`, all prefixed `--cc-`.

| Token | Hex | Use |
|---|---|---|
| `--cc-coral` | `#F07457` | Brand illustration, selected memory pins, decorative highlights |
| `--cc-coral-action` | `#C44D36` | Primary actions with white text; deliberately darker than decorative coral |
| `--cc-coral-soft` | `#FCE8DF` | Background behind subtle coral labels |
| `--cc-cobalt` | `#365CCB` | Explore state, routing controls, focus treatment |
| `--cc-cobalt-soft` | `#EAF0FF` | Secondary functional fills |
| `--cc-sky` | `#70BDE8` | Exploration pins, light illustration accent |
| `--cc-butter` | `#F8C95A` | Dates, paper tape, draft-pin accent |
| `--cc-butter-soft` | `#FFF2C5` | Date labels and soft highlight surfaces |
| `--cc-paper` | `#FFF9EE` | App background, scrapbook paper |
| `--cc-surface` | `#FFFEFA` | Forms, popups, functional cards |
| `--cc-ink` | `#22334B` | Primary copy and dark iconography |
| `--cc-muted` | `#617084` | Descriptive and supporting text |
| `--cc-outline` | `#E8DCCE` | Thin outlines |
| `--cc-focus` | `#365CCB` | Visible keyboard focus |

**Rules:** no white text on the light decorative coral; use `--cc-coral-action` for high-contrast buttons. Body text is ink. Do not give every tab, card, and annotation a different hue.

## 3. Typography

Two-font system. Fonts are loaded in `index.html` with sensible local fallbacks.

- **Fraunces** — brand, page titles, meaningful *short* phrases, occasional text-only memory stories.
- **DM Sans** — all controls, descriptions, navigation, long journal entries, metadata, and forms.
- Handwritten type, if added in M5.3, is for decorative phrases **only**, never someone's entire journal.

Scale guidance: display 40–56 px desktop / 34–40 px mobile; page title 28–34 px; card heading 18–22 px; body 15–16 px at 1.6–1.75 line-height; metadata 11–13 px. Avoid unlabeled 9 px text in controls.

## 4. Spacing, surfaces, and controls

- **Spacing rhythm:** 4 / 8 / 12 / 16 / 24 / 32 / 48 px. Density can vary by context, but not by arbitrary guessing.
- **Radii:** 8 px small, 14 px general-purpose, 22 px for large mobile sheets.
- **Borders:** thin and warm-neutral. Use shadows for actual visual elevation; not every card needs one.
- **Primary button:** dark coral fill, white label, 44 px minimum practical touch area. Example: `Save memory`.
- **Secondary button:** ivory or pale-blue fill and ink/cobalt label. Example: `Directions`.
- **Tertiary button:** low-emphasis text/icon affordance. Example: `Back`.
- **Iconography:** Lucide, consistent strokes, limited BookHeart branding. Avoid unmatched emoji icons in navigational controls.
- **Focus:** visible 3 px cobalt outline.

### Main Map

- The map fills the viewport except for the persistent two-item navigation bar.
- An editorial brand mark + brief campus identifier sit above a single search control.
- Explore is a **filter**, not a third page. The `x/16 explored` counter appears only when Explore is active.
- Drop a memory remains a clear global action **until a place preview/editor is open**; then it hides to avoid overlapping the popup.
- Featured locations have pins; identifiable named map labels remain clickable without extra icons; user-created places have their own pins. Custom pins do not affect the featured exploration count.

### Selected-place preview

- Opens next to its exact location, if there is room; can fall above/below when the screen is too narrow.
- Its entire rectangle is clamped to the **visible map viewport**, not vertically centered by a MapLibre popup transform.
- If there are multiple memories, the newest **logged** one appears first; only the memory list scrolls.
- The selected point stays visible when space permits; a connecting line links the popup to its true coordinate.
- Actions are always accessible. At a location near a viewport edge, never crop the title or buttons.
- Do not place the Drop a memory floating button over an open preview.

### Memory editor

- Fixed heading, independently scrollable form contents, and fixed Save/Back region.
- Desktop custom-pin editor sits beside the temporary pin and clamps to viewport edges.
- Mobile custom-pin editor uses the established bottom sheet with the temporary marker visible.
- No category picker or forced detailed dates. Notes required; photos and event date optional.

### Full place viewer

- Location header remains fixed, middle memories scroll, and Add Memory / Directions remain in the footer.
- Rich entries need comfortable line lengths and readable photos, not tiny tilted paper snippets.

### Time Capsule (M5.2 foundation)

- Still a chronological, scrollable memory feed. The full cylinder-to-scroll transformation is **not yet implemented**.
- Looser Postcard Pop composition: alternating photo heights, occasional subtle paper tape, cream cards, dates as simple paper labels.
- Long written entries use DM Sans for legibility; text-only memories get a gentle editorial serif treatment.
- Photos should be larger than geographical metadata; location links remain available at the bottom of each memory.
- No numbered memory cards or artificial achievements.
- M5.3 will replace the conventional gallery frame with the physical illustrated scroll, not merely place a cylinder animation above it.

## 5. Responsive behaviour

| Width | Map and editor | Time Capsule |
|---|---|---|
| Under 700 px | Bottom navigation, responsive map UI, mobile draft sheet, preview repositions above/below when no readable side width exists | One readable column, minimal overlap |
| 700–1023 px | Anchored map popup and custom-pin editor, floating controls | Responsive two-column feed where space allows |
| 1024 px+ | Full map canvas, anchored location cards, accessible side panel | Up to ~910 px of editorial composition |

Never allow a popup/editor to extend beyond the visible map or hide Save/Back below the screen boundary. Consider device safe-area insets and mobile keyboard visibility.

## 6. Motion

| Interaction | Treatment |
|---|---|
| Hover / focus | Colour and gentle elevation, ~150 ms |
| Floating preview | Fast entry, anchored to its selected location |
| Save memory | Immediate confirmation, never a full-screen celebration |
| Map pins | Never transform the actual geographic marker anchor |
| Time Capsule opening (M5.3) | Two detachable lids, dimensional illustrated cylinder, paper surface unfolding into a **vertical** scroll; responsive and reduced-motion-aware |

The Time Capsule animation should be **one coherent physical transformation**. It should not replay slowly every time users switch tabs. Animations must be skippable, support `prefers-reduced-motion`, and not prevent accessing memories.

## 7. Design QA / unslop checklist

Before closing M5.4, visually audit at least five generic/repetitive UI patterns and intentionally remove them. Specifically test: labels that don't add meaning; excess nested cards; padding inconsistencies; AI-sounding stock copy; gratuitous flourishes; colour with no semantic role; oversaturated buttons; missing focus/hover states; overlapping map overlays; and unreadable scrapbook arrangements on mobile.

## 8. What was implemented in M5.2 vs reserved

**Implemented:** foundational tokens, typography hierarchy, map chrome, controls, markers, selected-place previews with viewport-safe geometry, editor/sheet visual coherence, photo-forward pre-scroll Time Capsule, and responsive adjustments.

**Reserved for M5.3:** dimensional cylinder asset/illustration, dual lid opening, uninterrupted cylinder-to-paper morph, vertical unfurl, adaptive photo scrapbook composition, preserved reading position and reduced-motion fallbacks. No fabricated animation has been shipped in M5.2.
