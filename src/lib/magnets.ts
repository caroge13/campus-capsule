/** M5.6C.1: original image-generated ceramic/photo-real keepsakes.
 * The magnet is deterministically derived from memory ID, never list order.
 * No new persisted data; imports and edits retain the same assignment. */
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

export function magnetForMemory(id: string) {
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  const [name, description] = BANK[hash % BANK.length];
  return { url: `/art/real/${name}.png`, description };
}
