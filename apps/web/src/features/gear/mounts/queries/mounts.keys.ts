// The list key is the prefix of every other key: invalidating it covers them all,
// the photographers' list and the administrators' lists and details.
export const mountKeys = {
  all: ['mounts'] as const,
  admin: ['mounts', 'admin'] as const,
  detail: (id: string) => ['mounts', 'admin', id] as const,
};
