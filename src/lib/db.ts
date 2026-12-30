import Dexie, { type EntityTable } from 'dexie';
import type { Memory, MemoryPhoto, Place, PlaceVisit } from './types';
import { storageDatabaseName } from './storageScope';

export type SyncMetadata = { key: 'archive'; revision: number; signature: string };

export type CapsuleDb = Dexie & {
  customPlaces: EntityTable<Place, 'id'>;
  memories: EntityTable<Memory, 'id'>;
  photos: EntityTable<MemoryPhoto, 'id'>;
  placeVisits: EntityTable<PlaceVisit, 'placeId'>;
  explorePlaces: EntityTable<Place, 'id'>;
  syncMetadata: EntityTable<SyncMetadata, 'key'>;
};

export const db = createCapsuleDatabase(storageDatabaseName());

export function createCapsuleDatabase(name: string): CapsuleDb {
  const instance = new Dexie(name) as CapsuleDb;
  defineSchema(instance);
  return instance;
}

function defineSchema(db: CapsuleDb) {

// Keep original M1 database name and v1 schema. v2 adds a photo store;
// IndexedDB upgrades in place without deleting any existing memories.
db.version(1).stores({
  customPlaces: 'id, name',
  memories: 'id, placeId, eventDate, createdAt',
});
db.version(2).stores({
  customPlaces: 'id, name',
  memories: 'id, placeId, eventDate, createdAt',
  photos: 'id, memoryId, order',
});

// v3 adds optional place-level first/last visit dates without touching memories/photos.
db.version(3).stores({
  customPlaces: 'id, name',
  memories: 'id, placeId, eventDate, createdAt',
  photos: 'id, memoryId, order',
  placeVisits: 'placeId',
});

// v4 stores a personal Places to Go list without mutating any memories/photos.
db.version(4).stores({
  customPlaces: 'id, name',
  memories: 'id, placeId, eventDate, createdAt',
  photos: 'id, memoryId, order',
  placeVisits: 'placeId',
  explorePlaces: 'id, name',
});

// Account-only internal metadata. Guest data continues using the same database and is never cleared.
db.version(5).stores({
  customPlaces: 'id, name',
  memories: 'id, placeId, eventDate, createdAt',
  photos: 'id, memoryId, order',
  placeVisits: 'placeId',
  explorePlaces: 'id, name',
  syncMetadata: 'key',
});
}


export const memoriesFor = (placeId: string, memories: Memory[]) =>
  memories.filter(memory => memory.placeId === placeId)
    .sort((a, b) => (b.eventDate || b.createdAt).localeCompare(a.eventDate || a.createdAt));

export const shortDate = (value?: string) => {
  if (!value) return 'Date not added';
  if (/^\d{4}$/.test(value)) return value;
  if (/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
    const [year, month] = value.split('-').map(Number);
    return new Intl.DateTimeFormat('en-CA', { month: 'short', year: 'numeric' })
      .format(new Date(year, month - 1, 1, 12));
  }
  if (/^\d{4}-(0[1-9]|1[0-2])-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number);
    return new Intl.DateTimeFormat('en-CA', { month: 'short', day: 'numeric', year: 'numeric' })
      .format(new Date(year, month - 1, day, 12));
  }
  return 'Date not added';
};

/** Map preview order is when the memory was logged, not when it happened. */
export const memoriesLoggedAt = (placeId: string, memories: Memory[]) =>
  memories.filter(memory => memory.placeId === placeId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
