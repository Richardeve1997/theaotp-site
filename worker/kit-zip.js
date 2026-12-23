// Adds one small text file to a finished zip while it is being sent, so the worker never holds or unpacks the zip.
// A zip is its files, then an index of them, then 22 bytes saying where the index starts. So the buyer gets every byte before the
// index as it is, then the new file, then the index with one more line, then a new 22 bytes.
// kit.js uses this for the buyer's licence. upload-kit.mjs uses zipEnd() to turn away a zip this couldn't be done to.

const FILE = 0x04034b50, ENTRY = 0x02014b50, END = 0x06054b50;
const END_SIZE = 22;

// Reads the end of a zip. `bytes` is its last part, however much was read.
//   {folder, files, start, index}  the folder everything is in, how many files, where the index starts, and the index itself
//   {need}                         the index is longer than what was read: ask again for this many bytes
//   null                           a kind of zip this can't add to: a comment at the end, zip64, split in parts, or damaged
export function zipEnd(bytes) {
  const at = bytes.length - END_SIZE;
  if (at < 0) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const files = view.getUint16(at + 10, true), size = view.getUint32(at + 12, true), start = view.getUint32(at + 16, true);
  if (view.getUint32(at, true) !== END || view.getUint16(at + 20, true) !== 0) return null;
  if (view.getUint32(at + 4, true) !== 0 || view.getUint16(at + 8, true) !== files) return null;
  if (files < 1 || files > 60000 || start > 0xf0000000 || size > 0x1000000) return null;
  if (size + END_SIZE > bytes.length) return { need: size + END_SIZE };
  const index = bytes.subarray(at - size, at);
  if (view.getUint32(at - size, true) !== ENTRY) return null;
  const name = new TextDecoder().decode(index.subarray(46, 46 + view.getUint16(at - size + 28, true)));
  return { files, start, index, folder: name.slice(0, name.indexOf('/') + 1) };
}

// Everything that goes after the untouched files: the new file, the index with it added, and the new end.
export function zipRest({ files, start, index }, name, text, when = new Date()) {
  const title = new TextEncoder().encode(name), body = new TextEncoder().encode(text), check = crc32(body);
  const time = (when.getUTCHours() << 11) | (when.getUTCMinutes() << 5) | (when.getUTCSeconds() >> 1);
  const date = ((when.getUTCFullYear() - 1980) << 9) | ((when.getUTCMonth() + 1) << 5) | when.getUTCDate();
  const out = new Uint8Array(30 + title.length + body.length + index.length + 46 + title.length + END_SIZE);
  const view = new DataView(out.buffer);
  let at = 0;
  const two = (...numbers) => { for (const n of numbers) { view.setUint16(at, n, true); at += 2; } };
  const four = (...numbers) => { for (const n of numbers) { view.setUint32(at, n, true); at += 4; } };
  const put = (bytes) => { out.set(bytes, at); at += bytes.length; };
  // What the file and its line in the index both say: made for zip 2.0, no flags, stored as it is, when, its checksum, size, name.
  const about = () => { two(20, 0, 0, time, date); four(check, body.length, body.length); two(title.length, 0); };

  four(FILE); about(); put(title); put(body);
  const index2 = at;
  put(index);
  four(ENTRY); two((3 << 8) | 20); about(); two(0, 0, 1); four((0o100644 << 16) >>> 0, start); put(title);  // a text file anyone can read, on Unix
  const size = at - index2;
  four(END); two(0, 0, files + 1, files + 1); four(size, start + index2); two(0);
  return out;
}

// The checksum zips use. Bit by bit is slow, and fine for a page of text.
export function crc32(bytes) {
  let crc = ~0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return ~crc >>> 0;
}
