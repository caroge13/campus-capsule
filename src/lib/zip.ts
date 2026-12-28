/** Minimal, interoperable uncompressed ZIP reader/writer for Campus Capsule.
 * v5.1 streams CRC checks and keeps photo data as Blob references/slices.
 * No complete-archive arrayBuffer() and no second in-memory copy of each image.
 * Classic ZIP only (not ZIP64, encryption or compressed entries). Compatible with M4 ZIPs.
 */
const utf8 = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });
// Deliberately below the classic ZIP 4GB boundary. Browser/device limits still apply.
export const MAX_BACKUP_BYTES = 2 * 1024 * 1024 * 1024;
const MAX_ENTRIES = 10000;
const MAX_DIRECTORY_BYTES = 3 * 1024 * 1024;
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let j = 0; j < 8; j++) c = (c >>> 1) ^ ((c & 1) ? 0xedb88320 : 0);
  CRC_TABLE[i] = c >>> 0;
}
const set16 = (view: DataView, offset: number, value: number) => view.setUint16(offset, value, true);
const set32 = (view: DataView, offset: number, value: number) => view.setUint32(offset, value, true);
const get16 = (view: DataView, offset: number) => view.getUint16(offset, true);
const get32 = (view: DataView, offset: number) => view.getUint32(offset, true);
const safeName = (name: string) => Boolean(name && !name.startsWith('/') && !name.includes('\\') &&
  !name.split('/').some(part => part === '..' || part === '.') && !name.includes('\0') && name.length <= 200);

const asBlob = (data: Blob | Uint8Array): Blob => data instanceof Blob ? data : new Blob([new Uint8Array(data)]);

/** Read through a Blob chunk by chunk; avoids allocating gigabyte-sized buffers. */
async function checksum(blob: Blob): Promise<number> {
  let crc = 0xffffffff;
  const reader = blob.stream().getReader();
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      for (const b of value) crc = CRC_TABLE[(crc ^ b) & 0xff] ^ (crc >>> 8);
    }
  } finally { reader.releaseLock(); }
  return (crc ^ 0xffffffff) >>> 0;
}

export type ZipItem = { name: string; bytes: Blob | Uint8Array };
export async function createZip(items: ZipItem[]): Promise<Blob> {
  if (items.length < 1 || items.length > MAX_ENTRIES) throw new Error('Too many backup files.');
  const seen = new Set<string>();
  const chunks: BlobPart[] = [];
  const central: Uint8Array[] = [];
  let cursor = 0;
  for (const item of items) {
    if (!safeName(item.name) || seen.has(item.name)) throw new Error('Invalid backup file name.');
    seen.add(item.name);
    const name = utf8.encode(item.name);
    const data = asBlob(item.bytes);
    const size = data.size;
    const localSize = 30 + name.length;
    const centralSize = 46 + name.length;
    if (name.length > 0xffff || size > 0xffffffff || cursor + localSize + size + centralSize + 22 > MAX_BACKUP_BYTES) {
      throw new Error('Backup exceeds the 2 GB ZIP safety limit. Export from a device with more room or use smaller photo batches.');
    }
    const crc = await checksum(data);
    const local = new Uint8Array(localSize);
    const l = new DataView(local.buffer);
    set32(l, 0, 0x04034b50);
    set16(l, 4, 20);
    set16(l, 6, 0x0800);
    set16(l, 8, 0);
    set32(l, 14, crc);
    set32(l, 18, size);
    set32(l, 22, size);
    set16(l, 26, name.length);
    local.set(name, 30);
    // Blob accepts native Blob parts directly, without copying all photo bytes into JS arrays.
    chunks.push(local, data);

    const header = new Uint8Array(centralSize);
    const c = new DataView(header.buffer);
    set32(c, 0, 0x02014b50);
    set16(c, 4, 20);
    set16(c, 6, 20);
    set16(c, 8, 0x0800);
    set16(c, 10, 0);
    set32(c, 16, crc);
    set32(c, 20, size);
    set32(c, 24, size);
    set16(c, 28, name.length);
    set32(c, 42, cursor);
    header.set(name, 46);
    central.push(header);
    cursor += localSize + size;
  }
  const directorySize = central.reduce((total, item) => total + item.length, 0);
  if (cursor + directorySize + 22 > MAX_BACKUP_BYTES || directorySize > MAX_DIRECTORY_BYTES) throw new Error('Backup index is too large.');
  // Explicitly copy Uint8Array headers to ArrayBuffer-backed views (TS5.9 BlobPart safe).
  chunks.push(...central.map(part => new Uint8Array(part)));
  const end = new Uint8Array(22);
  const e = new DataView(end.buffer);
  set32(e, 0, 0x06054b50);
  set16(e, 8, items.length);
  set16(e, 10, items.length);
  set32(e, 12, directorySize);
  set32(e, 16, cursor);
  chunks.push(end);
  return new Blob(chunks, { type: 'application/zip' });
}

async function readPart(file: Blob, start: number, end: number): Promise<Uint8Array> {
  if (start < 0 || end < start || end > file.size) throw new Error('Backup ZIP has an invalid offset.');
  return new Uint8Array(await file.slice(start, end).arrayBuffer());
}

/** Verify headers, sizes and CRC of each entry while retaining Blob slices, not byte arrays. */
export async function parseZip(file: Blob): Promise<Map<string, Blob>> {
  if (!file.size || file.size > MAX_BACKUP_BYTES) throw new Error('Choose a backup ZIP smaller than 2 GB.');
  const tailStart = Math.max(0, file.size - 22 - 65535);
  const tail = await readPart(file, tailStart, file.size);
  if (tail.length < 22) throw new Error('Backup ZIP is incomplete.');
  const tailView = new DataView(tail.buffer);
  let end = -1;
  for (let i = tail.length - 22; i >= 0; i--) {
    if (get32(tailView, i) === 0x06054b50 && i + 22 + get16(tailView, i + 20) === tail.length) { end = i; break; }
  }
  if (end < 0) throw new Error('Backup ZIP has no valid ending.');
  if (get16(tailView, end + 4) || get16(tailView, end + 6)) throw new Error('Multi-disk ZIPs are unsupported.');
  const count = get16(tailView, end + 10);
  if (!count || count > MAX_ENTRIES || count !== get16(tailView, end + 8)) throw new Error('Invalid ZIP file count.');
  const directorySize = get32(tailView, end + 12);
  const directoryOffset = get32(tailView, end + 16);
  const endOffset = tailStart + end;
  if (directorySize > MAX_DIRECTORY_BYTES || directoryOffset + directorySize !== endOffset) throw new Error('Backup ZIP index is damaged.');
  const indexBytes = await readPart(file, directoryOffset, endOffset);
  const indexView = new DataView(indexBytes.buffer);
  const files = new Map<string, Blob>();
  let offset = 0;
  for (let i = 0; i < count; i++) {
    if (offset + 46 > indexBytes.length || get32(indexView, offset) !== 0x02014b50) throw new Error('Backup ZIP index is damaged.');
    const flags = get16(indexView, offset + 8);
    const method = get16(indexView, offset + 10);
    const crc = get32(indexView, offset + 16);
    const packed = get32(indexView, offset + 20);
    const unpacked = get32(indexView, offset + 24);
    const nameLength = get16(indexView, offset + 28);
    const extraLength = get16(indexView, offset + 30);
    const commentLength = get16(indexView, offset + 32);
    const localOffset = get32(indexView, offset + 42);
    const next = offset + 46 + nameLength + extraLength + commentLength;
    if (next > indexBytes.length || (flags & ~0x0800) !== 0 || method !== 0 || packed !== unpacked) throw new Error('Unsupported or damaged ZIP entry.');
    const name = decoder.decode(indexBytes.subarray(offset + 46, offset + 46 + nameLength));
    if (!safeName(name) || files.has(name)) throw new Error('Backup has an invalid or duplicate file name.');
    const local = await readPart(file, localOffset, localOffset + 30);
    const lv = new DataView(local.buffer);
    if (get32(lv, 0) !== 0x04034b50 || get16(lv, 6) !== flags || get16(lv, 8) !== 0 ||
      get32(lv, 14) !== crc || get32(lv, 18) !== packed || get32(lv, 22) !== unpacked) throw new Error('Backup entry header mismatch.');
    const localNameLength = get16(lv, 26);
    const localExtraLength = get16(lv, 28);
    const localName = decoder.decode(await readPart(file, localOffset + 30, localOffset + 30 + localNameLength));
    if (localName !== name) throw new Error('Backup entry name mismatch.');
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const dataEnd = dataStart + packed;
    if (dataEnd > directoryOffset) throw new Error('Backup file truncated.');
    const blob = file.slice(dataStart, dataEnd);
    if (await checksum(blob) !== crc) throw new Error(`Backup file failed its integrity check: ${name}`);
    files.set(name, blob);
    offset = next;
  }
  if (offset !== indexBytes.length) throw new Error('Unexpected data in ZIP index.');
  return files;
}
