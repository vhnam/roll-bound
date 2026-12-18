/** Starts a sentence with `noun` (a lower-case noun in the person's language). */
export const capitalize = (noun: string) =>
  noun.charAt(0).toLocaleUpperCase() + noun.slice(1);
