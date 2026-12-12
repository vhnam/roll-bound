const normalize = (text: string) =>
  text.toLowerCase().replaceAll(/\s+/g, ' ').trim();

type Searchable = { label: string; detail?: string };

/**
 * The options that match `query`, best first: a name that starts with it, then a name
 * that has it, then a description that has it. Equal ranks keep their order.
 */
export function rankOptions<Option extends Searchable>(
  options: readonly Option[],
  query: string
): Option[] {
  const needle = normalize(query);
  if (!needle) return [...options];
  const rank = ({ label, detail = '' }: Searchable) => {
    const name = normalize(label);
    if (name.startsWith(needle)) return 0;
    if (name.includes(needle)) return 1;
    if (normalize(detail).includes(needle)) return 2;
    return null;
  };
  return options
    .map((option, index) => ({ option, index, score: rank(option) }))
    .filter((entry) => entry.score !== null)
    .sort(
      (left, right) => left.score! - right.score! || left.index - right.index
    )
    .map((entry) => entry.option);
}
