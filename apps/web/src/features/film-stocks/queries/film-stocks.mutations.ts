import { useMutation, useQueryClient } from '@tanstack/react-query';

import { createFilmStock, updateFilmStock } from './film-stocks.apis';
import { filmStockKeys } from './film-stocks.keys';

function useRefetchFilmStocks() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: filmStockKeys.all });
}

export function useCreateFilmStockMutation() {
  const onSettled = useRefetchFilmStocks();
  return useMutation({ mutationFn: createFilmStock, onSettled });
}

export function useUpdateFilmStockMutation() {
  const onSettled = useRefetchFilmStocks();
  return useMutation({ mutationFn: updateFilmStock, onSettled });
}
