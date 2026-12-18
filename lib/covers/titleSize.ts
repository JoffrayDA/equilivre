/** Au-delà de ces seuils, le titre passe en petit pour tenir sur la couverture. */
const LONG_TITLE_CHARS = 32;
const LONG_WORD_CHARS = 10;
/** Le marque-page mange ~2 caractères de large sur les premières lignes. */
const LONG_WORD_CHARS_WITH_BOOKMARK = 8;

export function isLongTitle(title: string, withBookmark = false): boolean {
  const maxWord = withBookmark ? LONG_WORD_CHARS_WITH_BOOKMARK : LONG_WORD_CHARS;
  const longestWord = Math.max(0, ...title.split(/[\s’'-]+/).map((w) => w.length));
  return title.length > LONG_TITLE_CHARS || longestWord > maxWord;
}
