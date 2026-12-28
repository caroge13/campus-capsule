# Campus Capsule M5.6C.1 — image-based capsule prototype + map rollback

## What happened in M5.6C
M5.6C reused a concept image as an artistic reference but **did not integrate that image or its physical artifacts**. It applied procedural CSS/SVG gradients. The result naturally looked unlike the photorealistic reference. This pass corrects the mismatch by shipping actual image-generated object cutouts, an illustrated photographed roller cutout, a photo-frame overlay, and raster surface imagery.

## What M5.6C.1 changes
- **Restores the exact M5.6B.2 `src/App.tsx` and `src/m5-6b.css`.** All M5.6C map-page button, floating-nav, and search styling has been rolled back. M5.6B.2 map mode and list fixes remain.
- Adds `src/m5-6c1.css`, **scoped exclusively to `.cc-b`**, avoiding any map styling changes.
- Replaces the enamel roller SVG `<img>` sources with photographed PNG roller artwork from the approved generated concept, preserving short dramatic unroll timing and Replay.
- Adds transparent image-generated magnets (goose, bagel, Ferris wheel, horse, bowtie pasta, pink blossom, blue star, brass disc). Stable memory-ID hashing selects from the set; selection may change once on upgrade because the bank has changed, then remains stable on edits and imports.
- Adds image-derived natural masking/gingham tape and an instant-film frame with a transparent opening so user photo blobs render through the frame.
- Adds photographic paper and brushed-metal raster textures (the steel surface is a synthetic photographic-style material, not a full 3D rendering). Multi-photo filmstrip style remains interactive.
- Ships the complete sheet of **12 isolated transparent assets** under `public/art/real`, with extras reserved for future decoration.

## Important distinction and QA
This is a functional **asset-led prototype**, not a pixel-perfect reconstruction of a single composited concept image. Actual user photos, memory data, action controls, and responsive layout remain HTML/React for interactivity. Closed/open roller dimensions are animated versions of one photographed roller, not physically simulated 3D geometry.

Static checks completed: SVG and raster asset integrity, CSS parser, TypeScript syntax parser, and ZIP file integrity. npm dependencies cannot be installed in this runtime, so `npm run build`, full Vite app visual QA, and the live animation need verification in VS Code. Chromium screenshot of an isolated HTML prototype was blocked.

## Design & licensing
All new art comes from generated images created for this project. No external scrapbook kit is embedded. User-uploaded photos remain private and stored locally. Photo cutouts are decorative only.
