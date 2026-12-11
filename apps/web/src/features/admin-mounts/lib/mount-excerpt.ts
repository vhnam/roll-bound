const EXCERPT_MAX_LENGTH = 80;

/**
 * The first line of a Markdown description as plain text, cut at about 80
 * characters with an ellipsis. The mount choice and the admin table show it.
 */
export function mountExcerpt(description: string | null) {
  const firstLine = description
    ?.split('\n')
    .map((line) => line.trim())
    .find(Boolean);
  if (!firstLine) return '';

  const text = firstLine
    .replace(/^(?:#{1,6}\s+|>\s*|[-*+]\s+|\d+\.\s+)/, '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > EXCERPT_MAX_LENGTH
    ? `${text.slice(0, EXCERPT_MAX_LENGTH).trimEnd()}…`
    : text;
}
