/**
 * Undo common tricks for hiding words from filters: fancy Unicode letters,
 * invisible characters and "defanged" links.
 */
function normalizeText(text) {
  return String(text || '')
    .normalize('NFKC')
    .replace(/[\u00AD\u200B-\u200F\u2060\uFEFF]/g, '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\bhxxp/gi, 'http')
    .replace(/\[\.\]|\(\.\)/g, '.')
    .replace(/\brs\./gi, 'rs ');
}

const toWords = (text) => normalizeText(text).toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || [];

/**
 * True when a quote really comes from the text. Small differences in
 * punctuation or skipped words ("...") are accepted.
 */
function isQuotedFrom(quote, text) {
  const quoteWords = toWords(quote);
  if (quoteWords.length === 0) return false;
  const textWords = toWords(text);
  if (` ${textWords.join(' ')} `.includes(` ${quoteWords.join(' ')} `)) return true;
  if (quoteWords.length < 4) return false;
  const known = new Set(textWords);
  return quoteWords.filter((word) => known.has(word)).length / quoteWords.length >= 0.85;
}

module.exports = { normalizeText, toWords, isQuotedFrom };
