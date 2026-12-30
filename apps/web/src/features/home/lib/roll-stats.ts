import type { FilmRoll } from '@roll-bound/contracts';

// Map.groupBy needs the es2024 lib, which this app doesn't target.
function groupBy<Item>(items: Item[], keyOf: (item: Item) => string) {
  const groups = new Map<string, Item[]>();
  for (const item of items) {
    const key = keyOf(item);
    const group = groups.get(key);
    if (group) group.push(item);
    else groups.set(key, [item]);
  }
  return groups;
}

/** Hand-typed names: case and spacing don't split a brand or a shop. */
const clean = (name: string | null) =>
  name?.normalize('NFC').trim().replace(/\s+/g, ' ') ?? '';
const nameKey = (name: string | null) => clean(name).toLowerCase();

const byName = <Item extends { name: string }>(items: Item[]) =>
  items.sort((left, right) => left.name.localeCompare(right.name));

/** Purchase prices per currency, with how many rolls each total covers. */
export function totalPrices(rolls: FilmRoll[]) {
  const totals = new Map<string, { amount: number; count: number }>();
  for (const { purchasePrice } of rolls) {
    if (!purchasePrice) continue;
    const total = totals.get(purchasePrice.currency) ?? {
      amount: 0,
      count: 0,
    };
    totals.set(purchasePrice.currency, {
      amount: total.amount + Number(purchasePrice.amount),
      count: total.count + 1,
    });
  }
  return [...totals].map(([currency, total]) => ({ currency, ...total }));
}

/** Every roll, whatever its status, by brand. */
export function countByBrand(rolls: FilmRoll[]) {
  const brands = groupBy(rolls, (roll) => nameKey(roll.stock.brand));
  return byName(
    [...brands].map(([key, brandRolls]) => ({
      key,
      name: clean(brandRolls[0]!.stock.brand),
      count: brandRolls.length,
      totals: totalPrices(brandRolls),
    }))
  );
}

/**
 * Priced rolls by where the film was bought. Rolls with no source come last.
 */
export function spendBySource(rolls: FilmRoll[]) {
  const priced = rolls.filter((roll) => roll.purchasePrice);
  const sources = groupBy(priced, (roll) => nameKey(roll.source));
  return byName(
    [...sources].map(([key, sourceRolls]) => ({
      key,
      /** Empty when no source was recorded. */
      name: clean(sourceRolls[0]!.source),
      count: sourceRolls.length,
      totals: totalPrices(sourceRolls),
    }))
  ).sort((left, right) => Number(!left.name) - Number(!right.name));
}
