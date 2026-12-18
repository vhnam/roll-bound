const EXCERPT_MAX_LENGTH = 80;

const plain = (line: string) =>
  line
    .replace(/^(?:#{1,6}\s+|>\s*|[-*+]\s+|\d+\.\s+)/, '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** The whole Markdown description as plain text on one line, for searching. */
export function markdownPlainText(description: string | null) {
  return (description ?? '').split('\n').map(plain).filter(Boolean).join(' ');
}

/**
 * The first line of a Markdown description as plain text, cut at about 80
 * characters with an ellipsis, for lists and choices.
 */
export function markdownExcerpt(description: string | null) {
  const firstLine = description
    ?.split('\n')
    .map((line) => line.trim())
    .find(Boolean);
  if (!firstLine) return '';

  const text = plain(firstLine);
  return text.length > EXCERPT_MAX_LENGTH
    ? `${text.slice(0, EXCERPT_MAX_LENGTH).trimEnd()}…`
    : text;
}
