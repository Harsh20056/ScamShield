/**
 * Identify a file from its leading bytes. The type claimed by the client is
 * never trusted. Returns null for anything the scanner does not support.
 */
function detectFileType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  const startsWith = (...bytes) => bytes.every((byte, i) => buffer[i] === byte);

  if (buffer.toString('latin1', 0, 5) === '%PDF-') return 'application/pdf';
  if (startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return 'image/png';
  if (startsWith(0xff, 0xd8, 0xff)) return 'image/jpeg';
  if (buffer.toString('latin1', 0, 4) === 'RIFF' && buffer.toString('latin1', 8, 12) === 'WEBP') {
    return 'image/webp';
  }
  return null;
}

module.exports = detectFileType;
