import type { LabReceipt } from '@roll-bound/contracts';

import { apiRequest } from '#/shared/lib/api-client';

/** The one declaration of the receipt list; features share it through shared/. */
export const labReceiptsQuery = {
  queryKey: ['lab-receipts'],
  queryFn: () => apiRequest<LabReceipt[]>('/api/lab-receipts'),
};
