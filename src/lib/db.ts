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
  // Dates are stored at the precision the author remembers: YYYY,
  // YYYY-MM, or YYYY-MM-DD. Never invent an arbitrary month/day in the UI.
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
