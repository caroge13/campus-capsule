import { db, type CapsuleDb } from './db';
import { PERMANENT_PLACES } from './explorationCatalog';
import { validPartialDate } from './visits';
import type { Memory, MemoryPhoto, Place, PlaceVisit } from './types';
import { createZip, parseZip, MAX_BACKUP_BYTES, type ZipItem } from './zip';

const BACKUP_KIND = 'campus-capsule-backup';
const FORMAT_VERSION = 1;
const MAX_FILE_BYTES = MAX_BACKUP_BYTES;
const MAX_TEXT_BYTES = 6 * 1024 * 1024;
const MAX_RECORDS = 10000;
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });

type PhotoInfo = Omit<MemoryPhoto, 'data'> & { path: string; mime: string; size: number };
type Manifest = {
  kind: typeof BACKUP_KIND;
  formatVersion: typeof FORMAT_VERSION;
  campus: 'western';
  exportedAt: string;
  places: Place[];
  memories: Memory[];
  visits: PlaceVisit[];
  /** M5.3 optional extension. M4 and M5.1 backups omit this field. */
  explorePlaces?: Place[];
  photos: PhotoInfo[];
};
export type BackupPreview = {
  fileName: string;
  exportedAt: string;
  memoryCount: number;
  placeCount: number;
  photoCount: number;
  visitCount: number;
  bytes: number;
};
export type ImportMode = 'merge' | 'replace';
export type ImportResult = { memoriesAdded: number; placesAdded: number; photosAdded: number; visitsAdded: number; memoriesSkipped: number; replaced: boolean };
export type PreparedBackup = { preview: BackupPreview; manifest: Manifest; photos: MemoryPhoto[] };

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`Cannot restore backup: ${message}`);
}
function isObject(item: unknown): item is Record<string, unknown> {
  return typeof item === 'object' && item !== null && !Array.isArray(item);
}
function validTime(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d\d-\d\dT/.test(value) && !Number.isNaN(Date.parse(value));
}
function optionalDate(value: unknown) { return value === undefined || (typeof value === 'string' && value.length > 0 && validPartialDate(value)); }
function validId(value: unknown): value is string { return typeof value === 'string' && value.length > 0 && value.length <= 120 && !/[\\/\0]/.test(value); }
function validPlace(value: unknown): value is Place {
  if (!isObject(value)) return false;
  return validId(value.id) && typeof value.name === 'string' && value.name.length <= 150 && value.name.trim().length > 0 &&
    (value.kind === 'custom' || value.kind === 'secondary') &&
    typeof value.lat === 'number' && Number.isFinite(value.lat) && Math.abs(value.lat) <= 90 &&
    typeof value.lng === 'number' && Number.isFinite(value.lng) && Math.abs(value.lng) <= 180 &&
    (value.category === undefined || typeof value.category === 'string');
}
function validMemory(value: unknown): value is Memory {
  if (!isObject(value)) return false;
  return validId(value.id) && validId(value.placeId) && typeof value.text === 'string' && value.text.length > 0 && value.text.length <= 15000 &&
    optionalDate(value.eventDate) && validTime(value.createdAt) && validTime(value.updatedAt);
}
function validVisit(value: unknown): value is PlaceVisit {
  return isObject(value) && validId(value.placeId) && optionalDate(value.firstDate) && optionalDate(value.lastDate) && (value.visited === undefined || typeof value.visited === 'boolean') && validTime(value.updatedAt);
}
function validPhotoInfo(value: unknown): value is PhotoInfo {
  if (!isObject(value)) return false;
  return validId(value.id) && validId(value.memoryId) && typeof value.name === 'string' && value.name.length <= 255 &&
    typeof value.path === 'string' && /^photos\/[a-zA-Z0-9-]{1,120}\.(?:jpg|png|webp)$/.test(value.path) &&
    (value.mime === 'image/jpeg' || value.mime === 'image/png' || value.mime === 'image/webp') &&
    typeof value.order === 'number' && Number.isSafeInteger(value.order) && value.order >= 0 && value.order <= 100000 &&
    typeof value.size === 'number' && Number.isSafeInteger(value.size) && value.size > 0 && value.size <= MAX_FILE_BYTES &&
    validTime(value.createdAt);
}
function uniqueBy<T>(list: T[], key: (item: T) => string, description: string) {
  const ids = new Set<string>();
  for (const item of list) {
    const id = key(item);
    assert(!ids.has(id), `duplicate ${description} identifier`);
    ids.add(id);
  }
}

export async function exportBackup(source: CapsuleDb = db): Promise<{ filename: string; blob: Blob; counts: BackupPreview }> {
  const [places, memories, visits, photos, explorePlaces] = await source.transaction('r', source.customPlaces, source.memories, source.placeVisits, source.photos, source.explorePlaces,
    async () => Promise.all([source.customPlaces.toArray(), source.memories.toArray(), source.placeVisits.toArray(), source.photos.toArray(), source.explorePlaces.toArray()]));
  const exportedAt = new Date().toISOString();
  const items: ZipItem[] = [];
  const photoInfos: PhotoInfo[] = [];
  for (const photo of photos) {
    const mime = ['image/jpeg', 'image/png', 'image/webp'].includes(photo.data.type) ? photo.data.type : 'image/jpeg';
    const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
    const path = `photos/${photo.id}.${ext}`;
    const data = photo.data;
    photoInfos.push({ id: photo.id, memoryId: photo.memoryId, name: photo.name, order: photo.order,
      createdAt: photo.createdAt, path, mime, size: data.size });
    items.push({ name: path, bytes: data });
  }
  const manifest: Manifest = { kind: BACKUP_KIND, formatVersion: FORMAT_VERSION, campus: 'western',
    exportedAt, places, memories, visits, explorePlaces, photos: photoInfos };
  items.unshift({ name: 'manifest.json', bytes: encoder.encode(JSON.stringify(manifest, null, 2)) });
  const blob = await createZip(items);
  const filename = `campus-capsule-backup-${exportedAt.slice(0, 10)}.zip`;
  return { filename, blob, counts: {
    fileName: filename, exportedAt, memoryCount: memories.length, placeCount: places.length,
    photoCount: photos.length, visitCount: visits.length, bytes: blob.size,
  } };
}

export async function inspectBackup(file: File): Promise<PreparedBackup> {
  assert(file.size > 0 && file.size <= MAX_FILE_BYTES, 'choose a backup ZIP smaller than 2 GB');
  const files = await parseZip(file);
  const rawManifest = files.get('manifest.json');
  assert(rawManifest && rawManifest.size < MAX_TEXT_BYTES, 'manifest.json is missing or too large');
  let parsed: unknown;
  try { parsed = JSON.parse(decoder.decode(await rawManifest.arrayBuffer())); }
  catch { throw new Error('Cannot restore backup: manifest.json is not readable JSON.'); }
  assert(isObject(parsed) && parsed.kind === BACKUP_KIND && parsed.formatVersion === FORMAT_VERSION && parsed.campus === 'western',
    'this is not a supported Western Campus Capsule backup');
  assert(validTime(parsed.exportedAt), 'missing export date');
  assert(Array.isArray(parsed.places) && parsed.places.length <= MAX_RECORDS && parsed.places.every(validPlace), 'invalid custom places');
  assert(Array.isArray(parsed.memories) && parsed.memories.length <= MAX_RECORDS && parsed.memories.every(validMemory), 'invalid memories');
  assert(Array.isArray(parsed.visits) && parsed.visits.length <= MAX_RECORDS && parsed.visits.every(validVisit), 'invalid visit dates');
  assert(parsed.explorePlaces === undefined || (Array.isArray(parsed.explorePlaces) && parsed.explorePlaces.length <= MAX_RECORDS && parsed.explorePlaces.every((item: unknown) => validPlace(item) || (isObject(item) && item.kind === 'landmark' && typeof item.name === 'string' && typeof item.id === 'string' && typeof item.lat === 'number' && typeof item.lng === 'number'))), 'invalid places to explore');
  assert(Array.isArray(parsed.photos) && parsed.photos.length <= MAX_RECORDS && parsed.photos.every(validPhotoInfo), 'invalid photos');
  const manifest = parsed as Manifest;
  uniqueBy(manifest.places, item => item.id, 'place');
  uniqueBy(manifest.memories, item => item.id, 'memory');
  uniqueBy(manifest.visits, item => item.placeId, 'visit');
  uniqueBy(manifest.explorePlaces ?? [], item => item.id, 'exploration place');
  uniqueBy(manifest.photos, item => item.id, 'photo');
  uniqueBy(manifest.photos, item => item.path, 'photo file');
  const knownPlaces = new Set([...PERMANENT_PLACES.map(p => p.id), ...manifest.places.map(p => p.id)]);
  const memoryIds = new Set(manifest.memories.map(m => m.id));
  assert(manifest.memories.every(m => knownPlaces.has(m.placeId)), 'one or more memories reference missing places');
  assert(manifest.visits.every(v => knownPlaces.has(v.placeId)), 'one or more visit dates reference missing places');
  const photos: MemoryPhoto[] = [];
  for (const info of manifest.photos) {
    assert(memoryIds.has(info.memoryId), 'a photo references a missing memory');
    const bytes = files.get(info.path);
    assert(bytes && bytes.size === info.size, `missing photo: ${info.path}`);
    const signature = new Uint8Array(await bytes.slice(0, 12).arrayBuffer());
    const validSignature = info.mime === 'image/jpeg'
      ? signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff
      : info.mime === 'image/png'
      ? signature[0] === 0x89 && signature[1] === 0x50 && signature[2] === 0x4e && signature[3] === 0x47
      : signature[0] === 0x52 && signature[1] === 0x49 && signature[2] === 0x46 && signature[3] === 0x46;
    assert(validSignature, `unexpected image format: ${info.path}`);
    photos.push({ id: info.id, memoryId: info.memoryId, order: info.order, name: info.name,
      createdAt: info.createdAt, data: bytes.slice(0, bytes.size, info.mime) });
  }
  assert(files.size === photos.length + 1, 'ZIP contains files that are not part of the diary');
  return { manifest, photos, preview: {
    fileName: file.name, exportedAt: manifest.exportedAt, memoryCount: manifest.memories.length,
    placeCount: manifest.places.length, photoCount: manifest.photos.length,
    visitCount: manifest.visits.length, bytes: file.size,
  } };
}

/** One IndexedDB transaction: quota errors roll the whole restore back. */
export async function restoreBackup(backup: PreparedBackup, mode: ImportMode, target: CapsuleDb = db): Promise<ImportResult> {
  const { manifest, photos } = backup;
  return target.transaction('rw', target.customPlaces, target.memories, target.photos, target.placeVisits, target.explorePlaces, async () => {
    if (mode === 'replace') {
      await Promise.all([target.customPlaces.clear(), target.memories.clear(), target.photos.clear(), target.placeVisits.clear(), target.explorePlaces.clear()]);
      if (manifest.places.length) await target.customPlaces.bulkAdd(manifest.places);
      if (manifest.memories.length) await target.memories.bulkAdd(manifest.memories);
      if (photos.length) await target.photos.bulkAdd(photos);
      if (manifest.visits.length) await target.placeVisits.bulkAdd(manifest.visits);
      if (manifest.explorePlaces?.length) await target.explorePlaces.bulkAdd(manifest.explorePlaces);
      return { memoriesAdded: manifest.memories.length, placesAdded: manifest.places.length,
        photosAdded: photos.length, visitsAdded: manifest.visits.length, memoriesSkipped: 0, replaced: true };
    }
    const [currentPlaces, currentMemories, currentPhotos, currentVisits, currentExplores] = await Promise.all([
      target.customPlaces.toCollection().primaryKeys(), target.memories.toCollection().primaryKeys(),
      target.photos.toCollection().primaryKeys(), target.placeVisits.toCollection().primaryKeys(), target.explorePlaces.toCollection().primaryKeys(),
    ]);
    const filterMissing = <T>(list: T[], existing: (string | number)[], key: (item: T) => string) => {
      const ids = new Set(existing.map(String));
      return list.filter(item => !ids.has(key(item)));
    };
    const placesToAdd = filterMissing(manifest.places, currentPlaces, item => item.id);
    const memoriesToAdd = filterMissing(manifest.memories, currentMemories, item => item.id);
    // Only restore photos for newly imported memories. If a matching memory ID
    // already exists, importing old photos could undo intentional edits/deletions.
    const newlyImportedMemoryIds = new Set(memoriesToAdd.map(item => item.id));
    const photosToAdd = filterMissing(photos, currentPhotos, item => item.id)
      .filter(photo => newlyImportedMemoryIds.has(photo.memoryId));
    const visitsToAdd = filterMissing(manifest.visits, currentVisits, item => item.placeId);
    const exploreToAdd = filterMissing(manifest.explorePlaces ?? [], currentExplores, item => item.id);
    if (placesToAdd.length) await target.customPlaces.bulkAdd(placesToAdd);
    if (memoriesToAdd.length) await target.memories.bulkAdd(memoriesToAdd);
    if (photosToAdd.length) await target.photos.bulkAdd(photosToAdd);
    if (visitsToAdd.length) await target.placeVisits.bulkAdd(visitsToAdd);
    if (exploreToAdd.length) await target.explorePlaces.bulkAdd(exploreToAdd);
    return { memoriesAdded: memoriesToAdd.length, placesAdded: placesToAdd.length,
      photosAdded: photosToAdd.length, visitsAdded: visitsToAdd.length,
      memoriesSkipped: manifest.memories.length - memoriesToAdd.length, replaced: false };
  });
}

export function downloadBackup(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Safari needs time to begin the download before the object URL is revoked.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
