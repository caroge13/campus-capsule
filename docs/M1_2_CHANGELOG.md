# M1.2 Interaction improvements — December 27, 2026

## Improvements
1. Popup: always anchored to a left/right side of the selected landmark/personal pin; choose side based on projected position; cap width by available space so smaller screens keep the marker visible. Includes visual side-pointing popup tip styling.
2. Create pin: desktop double-click on blank map, touch long-press, or explicit Drop a memory button. Double-click zoom is disabled; double-clicking pin buttons doesn't open the editor.
3. Memory editor: one select to choose Not sure / Just the year / Month + year / Exact date, followed by only the chosen relevant input. Store ISO-like date string at original precision (same `eventDate` field; no database migration). Render with appropriate format in map popups, place details, and Time Capsule.
4. Explore: replace My Memories/Explore segmented choice with one Explore campus toggle; progress badge only visible in Explore. Places with notes count as visited regardless of current mode; custom pins don't affect denominator.

## Manual acceptance tests
- Click landmark pin in left half of map: popup opens to its right; pin remains visible. Repeat in right half and with a custom pin. Test near map edges and with a narrow/mobile viewport.
- Zoom/drag after selection: popup stays linked to the correct geographical location. Check markers don't wander on hover/zoom.
- Double-click blank ground on desktop: opens creation form; map does not double-click zoom. Double-click a pin: only selects pin, doesn't open creation form.
- On mobile/emulation: long-press blank ground to create pin, normal swipe pans map; button-based flow still works.
- Create memories dated just 2023, Sep 2023, and Sep 12, 2023. Verify display in popup and Time Capsule and correct forms when editing. Save a memory without date.
- A memory created at a curated landmark increments exploration even from default map. Two memories at one landmark count as one visited place. Creating custom pin doesn't increment curated total.
- Refresh with existing M1.1 data: memory entries and custom pins remain.

## Environment
Syntax-only TypeScript validation passed. A full package installation/build and browser test were not possible in the packaging environment; user should run `npm run build` in their project.
