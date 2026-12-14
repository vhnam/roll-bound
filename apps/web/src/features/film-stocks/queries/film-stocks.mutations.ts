import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createFilmStock, updateFilmStock } from './film-stocks.apis';
import { filmStockKeys } from './film-stocks.keys';

function useRefetchFilmStocks() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: filmStockKeys.all });
}

export function useCreateFilmStockMutation(createStock = createFilmStock) {
  const onSettled = useRefetchFilmStocks();
  return useMutation({ mutationFn: createStock, onSettled });
}

export function useUpdateFilmStockMutation(updateStock = updateFilmStock) {
  const onSettled = useRefetchFilmStocks();
  return useMutation({ mutationFn: updateStock, onSettled });
}
