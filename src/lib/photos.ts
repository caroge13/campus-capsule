/** Small, browser-friendly originals for a local-first time capsule.
 * Photos are compressed before entering IndexedDB. Signed-in users can opt
 * into syncing encrypted-in-transit private ZIP archives through Supabase.
 */
export type PreparedPhoto = { id: string; data: Blob; name: string; createdAt: string };
export const MAX_PHOTOS_PER_MEMORY = 8;
export const MAX_SOURCE_BYTES = 32 * 1024 * 1024;

export async function preparePhoto(file: File): Promise<PreparedPhoto> {
  if (!file.type.startsWith('image/')) throw new Error(`${file.name}: choose an image file.`);
  if (file.size > MAX_SOURCE_BYTES) throw new Error(`${file.name}: image exceeds 32 MB. Choose a smaller version.`);
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(`${file.name}: this image format isn't supported by your browser. Try JPEG or PNG.`);
  }
  try {
    const limit = 1600;
    const scale = Math.min(1, limit / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Photo processing is unavailable in this browser.');
    // JPEG has no transparency; use an ivory-white backing for PNGs with alpha.
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);
    const data = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not prepare this photo.')), 'image/jpeg', 0.83);
    });
    return { id: crypto.randomUUID(), data, name: file.name, createdAt: new Date().toISOString() };
  } finally {
    bitmap.close();
  }
}
