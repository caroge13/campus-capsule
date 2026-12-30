/** Original photo-real keepsake magnets. M6.0.3 allocates distinct designs
 * across current memories before reusing them, independent of display order.
 * No persisted data or cloud schema changes. */
const BANK = [
  ['goose', 'Ceramic Canadian goose'],
  ['bagel', 'Everything bagel magnet'],
  ['ferris-wheel', 'Enamel Ferris wheel'],
  ['horse', 'Ceramic horse'],
  ['bowtie-pasta', 'Bowtie pasta'],
  ['blossom', 'Pink blossom'],
  ['blue-star', 'Blue enamel star'],
  ['brass', 'Vintage brass magnet'],
] as const;

function hashId(id: string): number {
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash;
}

export type Magnet = { url: string; description: string };
function toMagnet(index: number): Magnet {
  const [name, description] = BANK[index];
  return { url: `/art/real/${name}.png`, description };
}

/** A deterministic allocation over stable memory IDs. For up to eight memories,
 * every card has a different magnet; more memories reuse the least-used design.
 * Sorting IDs avoids changing the assignments when the journal display is
 * reordered by date. No database or cloud schema changes are required. */
export function assignMagnets(ids: readonly string[]): Map<string, Magnet> {
  const assignments = new Map<string, Magnet>();
  const usage = new Array<number>(BANK.length).fill(0);
  for (const id of [...new Set(ids)].sort()) {
    const start = hashId(id) % BANK.length;
    let chosen = start;
    for (let offset = 1; offset < BANK.length; offset++) {
      const candidate = (start + offset) % BANK.length;
      if (usage[candidate] < usage[chosen]) chosen = candidate;
      if (usage[chosen] === 0) break;
    }
    usage[chosen]++;
    assignments.set(id, toMagnet(chosen));
  }
  return assignments;
}

export function magnetForMemory(id: string): Magnet {
  return toMagnet(hashId(id) % BANK.length);
}
