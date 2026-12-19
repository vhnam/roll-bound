import { camerasQuery } from '#/shared/lib/cameras-query';

// The list key is the prefix of every detail key: invalidating it covers both.
export const cameraKeys = {
  all: camerasQuery.queryKey,
  detail: (id: string) => [...cameraKeys.all, id] as const,
};
