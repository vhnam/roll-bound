// The list key is the prefix of every detail key: invalidating it covers both.
export const cameraKeys = {
  all: ['gear', 'cameras'] as const,
  detail: (id: string) => [...cameraKeys.all, id] as const,
};
