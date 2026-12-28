# M4 — Local data durability, portable backup & restore

## Product decisions

- Backup management belongs to **Time Capsule**, not a new navigation tab. It appears as a quiet `Backup & restore` action just below the memory count.
- Keep the browser-first, account-free MVP. No cloud services, API keys, or paid storage are added here.
- Export an independently readable **ZIP** with `manifest.json` and each saved photo as a separate file. No base64-encoded photos, no third-party ZIP library.
- Show archive counts and date **before** the user imports it. Only exports made by Campus Capsule for Western University are accepted.
- Default restore mode **Add what's missing**: add missing places, memory entries, their photos and visit date records; preserve existing records with the same IDs, including intentional photo edits.
- Alternative restore mode **Replace this diary**: erase and replace all local places, memories, photos and visit dates **in a single transaction**. Requires typing `REPLACE`.
- Offer the browser's opt-in persistence request (`navigator.storage.persist`) where available. It reduces some forms of eviction, but is not a backup.

## ZIP backup layout

```
campus-capsule-backup-YYYY-MM-DD.zip
├── manifest.json
└── photos/
    ├── <photo-id>.jpg
    └── ...
```

The manifest has an archive format version, campus identifier, UTC export timestamp, all custom/secondary places, all memories, all optional first/last visit records, and a metadata reference for each photo. The 16 featured Western landmarks ship in the app and do not need to be duplicated in the backup.

For accurate restoration: event dates retain YYYY / YYYY-MM / YYYY-MM-DD precision; photo order, name, MIME and timestamps are included. Saved photo blobs remain local, and are downloaded unchanged (they were already resized on upload during M2).

## Safety and privacy

- Imports check backup identity/version, record shape, unique identifiers, place and memory relationships, photo existence, and ZIP CRC32 checksums before touching IndexedDB.
- Restore is atomic in Dexie's IndexedDB transaction; a failure such as insufficient quota should roll back the whole transaction.
- Existing local records are not overwritten by the default merge. In particular, photos intentionally removed from an existing memory are not silently resurrected.
- Backups are **manual**. They are saved wherever the user's browser downloads them and are **not** automatically uploaded anywhere.
- The browser's `persist()` request is not guaranteed to be granted and does not protect against intentional site-data clearing or device loss.
- Only use backups from a trusted source. ZIP import is restricted to a 250 MB prototype limit, to stored/uncompressed ZIP entries of the format produced by this app.

## QA checklist

1. **Before testing restore**, export a ZIP and confirm it exists in your downloads. In File Explorer, the ZIP should contain `manifest.json` and your saved `photos/` files.
2. Add a test memory with one photo and a partial date, plus a custom pin and optional visit dates. Export a fresh backup.
3. Make another temporary memory, import the exported ZIP using the default merge. Verify the new entry was not deleted, and duplicates were not created.
4. In a **separate browser profile or private window**, open the same localhost URL and import the ZIP, then check the memories, custom pins, photos, date precision, and explored count. Private-browser data may disappear when the window closes; that's fine for testing.
5. Optional: choose Replace; the action must remain disabled until you enter `REPLACE`. Avoid actually replacing your original diary unless you've kept an additional backup.
6. Try an unrelated or damaged ZIP: it should be rejected with an error before writing any data.
7. Run `npm run build` locally.

## Technical constraints

- No IndexedDB schema changes: original database name `campus-capsule-v1`, schema v3, and all existing data remain in place.
- No dependency changes; `src/lib/zip.ts` is a minimal, strict ZIP store-only writer/reader.
- The 250 MB single-file ZIP limit is intentional for a low-volume, local-first MVP. Larger archives will need chunked export/import or a verified production library before scaling.
- Automated test scripts were run against generated ZIPs, including independent parsing with Python `zipfile`, round trips with text/date/photo records, merge/replace semantics, duplicate handling, and corruption rejection. Full Vite browser build was unavailable in this environment because the npm registry/dependencies were inaccessible.

## Future milestones

- M5: emotional Time Capsule cylinder-to-scroll experience, art direction, unslop design pass.
- M6: PWA/testing/Vercel deployment, plus explicit decision on optional account/cloud backup for public use.
