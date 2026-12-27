import Dexie, { type EntityTable } from 'dexie';
import type { Memory, Place } from './types';

const db = new Dexie('campus-capsule-v1') as Dexie & {
  customPlaces: EntityTable<Place, 'id'>;
  memories: EntityTable<Memory, 'id'>;
};

db.version(1).stores({
  customPlaces: 'id, name',
  memories: 'id, placeId, eventDate, createdAt',
});

export { db };

export const memoriesFor = (placeId: string, memories: Memory[]) =>
  memories.filter((memory) => memory.placeId === placeId)
    .sort((a, b) => (b.eventDate || b.createdAt).localeCompare(a.eventDate || a.createdAt));

export const shortDate = (value?: string) => {
  if (!value) return 'Date not added';
  const normalized = value.length === 10 ? `${value}T12:00:00` : value;
  return new Date(normalized).toLocaleDateString('en-CA', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
};
