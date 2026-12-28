# Campus Capsule — M5.5: Magnetic Time Capsule

## Experience

- Replaces the former 330px paper-scroll capsule with a larger illustrated coral-and-brass keepsake cylinder.
- Retains **one sheet DOM element** for the rolled physical cylinder AND the expanded magnetic board. During the transition, the exterior painted shell retracts into an upper roller, exposing the underlying graphite magnetic face.
- Original inline SVG engraving evokes campus architecture on the barrel; engraved graphics retract with the painted surface rather than floating over the final board.
- Brass caps detach first, the surface unfurls second, then scrapbook memories appear on the expanded same sheet.
- The inner interface remains existing functional memory content: no changes to database, editing, image handling, route navigation, or backup.
- Memory cards are photo-forward and more varied on desktop, held by illustrative magnets. Mobile uses a single-column layout with accessible reading order.
- Every tab entry replays the short animation; Skip instantly reveals the board. Reduced motion skips automatically. Focus cannot move into hidden memory content until the animation is complete.
- Capsule scroll is reset when re-entering the tab so the opening isn't hidden offscreen.

## Implementation

- `src/components/CapsuleReveal.tsx` — four-phase state machine (closed → unlatching → unfurling → open); simple local timers cleaned up on unmount/skip; an original vector engraving; a single persistent sheet element.
- `src/m5-5.css` — isolated custom styles and decorative metal/material layers. Existing `m5-3.css` still contains legacy discovery CSS and unused former capsule styles; no deletion to avoid accidentally changing map UI.
- `src/main.tsx` — imports the M5.5 styles last.

## Reality check

The illusion is an intentionally lightweight 2.5D UI animation made with CSS/SVG, **not** a 3D physical-simulation engine. The metal roll is metaphorical; the content expands into a scrolling board after the animation. Evaluate continuity, timing, and perceived dimensionality with real device testing. More elaborate mesh deformation or video assets can be explored in M5.6 if needed, without altering the memory storage layer.

## Suggested test plan

- Desktop: 1440x900, mobile: 390x844 and 320x640.
- Normal and reduced motion; click Skip early and late; rapid navigation between tabs.
- Many memories, one memory, and zero memories.
- Multiple photos, editing via the card, location links back to map, backup action.
- Check that nothing scrolls behind the bottom nav and no horizontal overflow appears.
