import { db } from './db';

/** M5.6A: remove stale stars that refer to places already visited. This also
 * repairs older diaries restored from backups. Atomic, idempotent, and safe
 * to run on every app start: only existing completed-place stars are removed.
 */
export async function reconcileVisitedWishlist(): Promise<number> {
  return db.transaction('rw', db.explorePlaces, db.memories, db.placeVisits, async () => {
    const [stars, memories, visits] = await Promise.all([
      db.explorePlaces.toArray(), db.memories.toArray(), db.placeVisits.toArray(),
    ]);
    const visited = new Set([
      ...memories.map(memory => memory.placeId),
      ...visits.filter(visit => visit.visited).map(visit => visit.placeId),
    ]);
    const staleIds = stars.filter(place => visited.has(place.id)).map(place => place.id);
    if (staleIds.length) await db.explorePlaces.bulkDelete(staleIds);
    return staleIds.length;
  });
}
