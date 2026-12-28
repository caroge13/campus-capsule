# M5.6C changelog

## Summary
M5.6C turns the approved visual direction into source code: a **hybrid-clean realistic Time Capsule** and a matching **map UI surface refresh**.

## Highlights

### 1) Capsule realism pass
- Preserved the improved short dramatic unfurl and replay interaction from M5.6B.
- Re-styled the opened capsule board to feel more like a real brushed-metal magnetic surface.
- Reduced the scrapbook clutter and leaned toward a cleaner fridge arrangement with light paper/tape accents.
- Refined header paper, memory-card surfaces, polaroid / strip treatments, and shadows.

### 2) Shared material system for map UI
- Added original reusable texture assets:
  - `paper-cream.svg`
  - `coral-enamel.svg`
  - `graphite-brush.svg`
  - `masking-tape.svg`
- Applied those surfaces to key map UI elements so the app feels cohesive instead of split between “map UI” and “capsule UI”.

### 3) Stronger tab isolation
- The map remains mounted for state preservation.
- When the capsule tab is active, MapLibre markers, overlays, and map affordances are explicitly hidden so they cannot visually bleed into the Time Capsule.

## Changed files
- `src/App.tsx`
- `src/m5-6b.css`
- `public/art/ui/paper-cream.svg`
- `public/art/ui/coral-enamel.svg`
- `public/art/ui/graphite-brush.svg`
- `public/art/ui/masking-tape.svg`

## No schema change
- IndexedDB name unchanged.
- Dexie schema version unchanged.
- No new npm packages.
