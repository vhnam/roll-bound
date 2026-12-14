export const filmStockKeys = {
  all: ['film-stocks'] as const,
  detail: (id: string) => [...filmStockKeys.all, id] as const,
};
