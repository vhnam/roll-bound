// The list key is the prefix of every detail key: invalidating it covers both.
export const lensKeys = {
  all: ['gear', 'lenses'] as const,
  detail: (id: string) => [...lensKeys.all, id] as const,
};
