/** Small ZIP (stored/no compression) writer and reader, for our own portable
 * backups. JPEGs are already compressed, so this needs no extra dependency.
 * This is NOT a general-purpose ZIP extractor: unsupported archive features
 * are rejected rather than interpreted loosely.
 */
const utf8 = new TextEncoder();
const utf8Decoder = new TextDecoder('utf-8', { fatal: true });
const LIMIT = 250 * 1024 * 1024;
const MAX_ENTRIES = 10000;

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let bit = 0; bit < 8; bit++) c = (c >>> 1) ^ ((c & 1) ? 0xedb88320 : 0);
  CRC_TABLE[i] = c >>> 0;
}
function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function set16(view: DataView, offset: number, value: number) { view.setUint16(offset, value, true); }
function set32(view: DataView, offset: number, value: number) { view.setUint32(offset, value, true); }
function get16(view: DataView, offset: number) { return view.getUint16(offset, true); }
function get32(view: DataView, offset: number) { return view.getUint32(offset, true); }

function safeName(name: string): boolean {
  return Boolean(name && !name.startsWith('/') && !name.includes('\\') &&
    !name.split('/').some(part => part === '..' || part === '.') &&
    !name.includes('\0') && name.length <= 200);
}

export type ZipItem = { name: string; bytes: Uint8Array };
export function createZip(items: ZipItem[]): Blob {
  if (items.length < 1 || items.length > MAX_ENTRIES) throw new Error('Too many backup files.');
  const seen = new Set<string>();
  const chunks: BlobPart[] = [];
  const central: Uint8Array[] = [];
  let cursor = 0;
  for (const item of items) {
    if (!safeName(item.name) || seen.has(item.name)) throw new Error('Invalid backup file name.');
    seen.add(item.name);
    const name = utf8.encode(item.name);
    const size = item.bytes.byteLength;
    if (name.length > 0xffff || size > 0xffffffff || cursor + size > LIMIT) throw new Error('Backup exceeds the 250 MB prototype limit.');
    const crc = crc32(item.bytes);
    const local = new Uint8Array(30 + name.length);
    const l = new DataView(local.buffer);
    set32(l, 0, 0x04034b50);
    set16(l, 4, 20); // version 2.0
    set16(l, 6, 0x0800); // UTF-8 names, no data descriptor
    set16(l, 8, 0); // stored
    set32(l, 14, crc);
    set32(l, 18, size);
    set32(l, 22, size);
    set16(l, 26, name.length);
    local.set(name, 30);
    chunks.push(local, new Uint8Array(item.bytes));

    const header = new Uint8Array(46 + name.length);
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
    cursor += local.length + size;
  }
  const centralLength = central.reduce((sum, part) => sum + part.length, 0);
  if (cursor + centralLength + 22 > LIMIT) throw new Error('Backup exceeds the 250 MB prototype limit.');
  chunks.push(...central.map(part => new Uint8Array(part)));  const end = new Uint8Array(22);
  const e = new DataView(end.buffer);
  set32(e, 0, 0x06054b50);
  set16(e, 8, items.length);
  set16(e, 10, items.length);
  set32(e, 12, centralLength);
  set32(e, 16, cursor);
  chunks.push(end);
  return new Blob(chunks, { type: 'application/zip' });
}

export function parseZip(array: ArrayBuffer): Map<string, Uint8Array> {
  if (array.byteLength > LIMIT) throw new Error('That backup is over 250 MB. Import a smaller backup.');
  const bytes = new Uint8Array(array);
  const view = new DataView(array);
  if (bytes.length < 22) throw new Error('Backup ZIP is incomplete.');
  let end = -1;
  const start = Math.max(0, bytes.length - 22 - 65535);
  for (let i = bytes.length - 22; i >= start; i--) {
    if (get32(view, i) === 0x06054b50 && i + 22 + get16(view, i + 20) === bytes.length) { end = i; break; }
  }
  if (end < 0) throw new Error('Backup ZIP has no valid ending.');
  if (get16(view, end + 4) || get16(view, end + 6)) throw new Error('Multi-disk ZIP backups are unsupported.');
  const count = get16(view, end + 10);
  if (count > MAX_ENTRIES || !count || count !== get16(view, end + 8)) throw new Error('Invalid backup file count.');
  const directoryBytes = get32(view, end + 12);
  const directoryOffset = get32(view, end + 16);
  if (directoryOffset + directoryBytes !== end) throw new Error('Backup ZIP index is damaged.');
  const extracted = new Map<string, Uint8Array>();
  let offset = directoryOffset;
  for (let index = 0; index < count; index++) {
    if (offset + 46 > end || get32(view, offset) !== 0x02014b50) throw new Error('Backup ZIP index is damaged.');
    const flags = get16(view, offset + 8);
    const method = get16(view, offset + 10);
    const crc = get32(view, offset + 16);
    const packed = get32(view, offset + 20);
    const unpacked = get32(view, offset + 24);
    const nameLength = get16(view, offset + 28);
    const extraLength = get16(view, offset + 30);
    const commentLength = get16(view, offset + 32);
    const localOffset = get32(view, offset + 42);
    const next = offset + 46 + nameLength + extraLength + commentLength;
    if (next > end || (flags & 0x0009) || method !== 0 || packed !== unpacked || packed > LIMIT) throw new Error('Unsupported or damaged backup ZIP.');
    const name = utf8Decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLength));
    if (!safeName(name) || extracted.has(name)) throw new Error('Backup has an invalid or duplicate file name.');
    if (localOffset + 30 > directoryOffset || get32(view, localOffset) !== 0x04034b50) throw new Error('Backup file header is damaged.');
    const localNameLength = get16(view, localOffset + 26);
    const localExtraLength = get16(view, localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const dataEnd = dataStart + packed;
    if (dataEnd > directoryOffset) throw new Error('Backup photo or manifest is truncated.');
    const localName = utf8Decoder.decode(bytes.subarray(localOffset + 30, localOffset + 30 + localNameLength));
    if (localName !== name || get16(view, localOffset + 8) !== 0 || get32(view, localOffset + 14) !== crc || get32(view, localOffset + 18) !== packed) {
      throw new Error('Backup file headers do not match.');
    }
    const contents = bytes.subarray(dataStart, dataEnd);
    if (crc32(contents) !== crc) throw new Error(`Backup file failed its integrity check: ${name}`);
    extracted.set(name, contents);
    offset = next;
  }
  if (offset !== end) throw new Error('Unexpected data in backup ZIP index.');
  return extracted;
}
