/** The api calls the shared gear hooks make, for one gear type. */
export type GearWrites<Item> = {
  /** Reads the item from the api; rejects with a 404 once it is gone. */
  fetchLatest: (id: string) => Promise<Item>;
  /** A complete update, based on the version in `item`. */
  update: (item: Item) => Promise<Item>;
  remove: (item: Item) => Promise<unknown>;
};
