// FR-12: helpers for Bangla + English search

// ড় ঢ় য় can be typed as one letter, or as two (ড + ় nukta).
// Both look the same on screen, so we search for both ways.
const NUKTA_LETTERS = [
  ['ড়', 'ড়'], // ড়
  ['ঢ়', 'ঢ়'], // ঢ়
  ['য়', 'য়'], // য়
];

// "গুড়" -> ["গুড়" (one letter), "গুড়" (two letters)]
function spellings(word) {
  let joined = word.toLowerCase();
  let split = joined;
  for (const [one, two] of NUKTA_LETTERS) {
    joined = joined.split(two).join(one);
    split = split.split(one).join(two);
  }
  return [...new Set([joined, split])];
}

// Makes % and _ normal letters inside LIKE
const escapeLike = (s) => s.replace(/[\\%_]/g, '\\$&');

// Builds SQL so every word matches at least one field.
// "rajshahi mango" -> (fields LIKE %rajshahi%) AND (fields LIKE %mango%)
function searchSql(text, fields) {
  const where = [];
  const params = [];
  const words = text.split(/\s+/).filter(Boolean).slice(0, 5);

  for (const word of words) {
    const likes = [];
    for (const field of fields) {
      for (const s of spellings(word)) {
        likes.push(`${field} LIKE ?`);
        params.push(`%${escapeLike(s)}%`);
      }
    }
    where.push(`(${likes.join(' OR ')})`);
  }
  return { where, params };
}

module.exports = { spellings, searchSql };
