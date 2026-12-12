/** Form values by field: text, switches and lists, as React Hook Form holds them. */
export type FormValues = Record<string, unknown>;

export const isSameValue = (first: unknown, second: unknown) =>
  JSON.stringify(first) === JSON.stringify(second);

export const isSameForm = (first: FormValues, second: FormValues) =>
  Object.keys(first).every((key) => isSameValue(first[key], second[key]));

/**
 * Puts the fields changed between `from` and `draft` on top of `latest` (spec: AC25).
 * The fields of a group count as one. `others` are the fields that both sides changed
 * to different values: the draft keeps them, and the photographer sees the latest.
 */
export function mergeDraft<Values extends FormValues>(
  from: Values,
  draft: Values,
  latest: Values,
  groups: readonly (readonly string[])[]
) {
  const values: FormValues = { ...latest };
  const others: string[] = [];
  const grouped = new Set<string>();
  const units: string[][] = [];
  // Earlier groups win a field that two groups list.
  for (const group of [...groups, ...Object.keys(latest).map((key) => [key])]) {
    const unit = group.filter((key) => !grouped.has(key));
    unit.forEach((key) => grouped.add(key));
    if (unit.length > 0) units.push(unit);
  }

  for (const unit of units) {
    const changed = (side: Values) =>
      unit.some((key) => !isSameValue(side[key], from[key]));
    if (!changed(draft)) continue;
    const differing = unit.filter(
      (key) => !isSameValue(draft[key], latest[key])
    );
    unit.forEach((key) => (values[key] = draft[key]));
    if (changed(latest)) others.push(...differing);
  }
  return { values: values as Values, others };
}
