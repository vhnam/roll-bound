/** Sources recorded on earlier rolls that contain `text`, most used first. */
export function sourceSuggestions(
  rolls: { source: string | null }[],
  text: string
): string[] {
  const used = new Map<string, { source: string; count: number }>();
  for (const roll of rolls) {
    const source = roll.source?.trim();
    if (!source) continue;
    const key = source.toLowerCase();
    const entry = used.get(key);
    if (entry) entry.count += 1;
    else used.set(key, { source, count: 1 });
  }
  const typed = text.trim().toLowerCase();
  return [...used]
    .filter(([key]) => key !== typed && key.includes(typed))
    .map(([, entry]) => entry)
    .sort(
      (first, second) =>
        second.count - first.count || first.source.localeCompare(second.source)
    )
    .map((entry) => entry.source);
}
