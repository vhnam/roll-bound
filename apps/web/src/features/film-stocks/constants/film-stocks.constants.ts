export const FILM_STOCKS_PATH = '/film/stocks';
export const NEW_FILM_STOCK_PATH = `${FILM_STOCKS_PATH}/new`;
export const filmStockPath = (id: string) =>
  `${FILM_STOCKS_PATH}/${encodeURIComponent(id)}`;
export const filmStockEditPath = (id: string) => `${filmStockPath(id)}/edit`;

/** Element ids that focus moves to after a restore. */
export const filmStockTabId = (tab: string) => `film-stock-tab-${tab}`;
export const restoreButtonId = (id: string) => `restore-film-stock-${id}`;
