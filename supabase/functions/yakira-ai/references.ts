const MAX_REFERENCE_CHARS = 12000;
const PIECE_CHARS = 1500;

/** The author sees everything. A reader only gets files unlocked by the chapter they've reached. */
export function unlockedReferences(rows: any[], isAuthor: boolean, chapter: number, chapterCount: number) {
  return rows.filter((row) => isAuthor
    || (row.unlock_chapter === null ? chapterCount > 0 && chapter >= chapterCount : chapter >= row.unlock_chapter));
}

/** Short files go in whole. Longer ones are cut into pieces and the most relevant kept, to limit cost. */
export function referenceContext(rows: any[], message: string) {
  const pieces = rows.flatMap((row) => {
    const out = [];
    for (let at = 0; at < row.content.length; at += PIECE_CHARS) {
      out.push({ name: row.file_name, order: out.length, text: row.content.slice(at, at + PIECE_CHARS) });
    }
    return out;
  });
  const terms = [...new Set(message.toLowerCase().match(/[a-z0-9]{3,}/g) || [])];
  const score = (text: string) => terms.filter((term) => text.toLowerCase().includes(term)).length;
  // Relevance first; on a tie, the start of each file (usually the character's basics).
  const ranked = [...pieces].sort((a, b) => score(b.text) - score(a.text) || a.order - b.order);
  let used = 0;
  const chosen = new Set(ranked.filter((piece) => (used += piece.text.length) <= MAX_REFERENCE_CHARS));
  return pieces.filter((piece) => chosen.has(piece))
    .map((piece) => `[Reference file: ${piece.name}]\n${piece.text}`).join("\n\n");
}
