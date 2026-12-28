# Campus Capsule · M5.6A.2 — VS Code drop-in upgrade

**Install this patch over M5.6A.1** (the version with confirmed fixed pin drift). No npm dependency or IndexedDB schema changes.

1. In the running M5.6A.1 app, open **Time Capsule → Backup & restore** and **export a ZIP backup** before editing. Keep it somewhere safe.
2. Stop Vite (`Ctrl+C`) in the VS Code terminal.
3. Unzip `campus-capsule-m5-6a-2-patch.zip`. Copy its **`src/` and `docs/` folders** plus `README.md` and this file **into the ROOT** of the existing Campus Capsule project (the folder containing `package.json`). Choose **replace** for matching files. Keep your existing `.env.local` and other project files.
4. Run `npm run dev`, then `npm run build`. Existing `node_modules` can be reused.
5. Keep using the **same browser and URL/port** (`http://localhost:5173`, not an alternate hostname or port). Do **not** clear site data, browser storage, or IndexedDB.

### Fast smoke test

- Pins stay geographically attached while panning/zooming.
- The old bottom bar is gone; the floating Map/Time Capsule dock works.
- Explore Campus and Want to Visit modes are mutually exclusive; unrelated pins shrink and fade.
- At close zoom, multiple nearby locations show **individual pins**, not numeric badges.
- Taylor Library and Beryl Ivey Garden are searchable/pinnable, even if online discovery fails.
- The Grad Club has one default pin; Middlesex College is still searchable.
- Place popup has a plain title-row star and plain close X.
- Want to Visit list uses the **right-aligned star** to unstar and offers a 6.5-second Undo.
- Map legend is in the info/About panel. Existing memories and Time Capsule ZIP backup still work.

**Important:** The assistant couldn't run the full Vite build due an unavailable npm registry. Local browser testing remains important. See `docs/M5_6A_2_CHANGELOG.md` for details and a longer QA checklist.
