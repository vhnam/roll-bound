import type {
  CreateLabReceiptBody,
  LabReceipt,
  UpdateLabReceiptBody,
} from '@roll-bound/contracts';

import { apiRequest } from '#/shared/lib/api-client';

export const LAB_RECEIPTS_PATH = '/film/receipts';
export const editReceiptPath = (id: string) =>
  `${LAB_RECEIPTS_PATH}/${id}/edit`;

export const labReceiptsQuery = {
  queryKey: ['lab-receipts'],
  queryFn: () => apiRequest<LabReceipt[]>('/api/lab-receipts'),
};

const receiptApiPath = (id: string) =>
  `/api/lab-receipts/${encodeURIComponent(id)}`;

export const receiptQuery = (id: string) => ({
  queryKey: [...labReceiptsQuery.queryKey, id],
  queryFn: () => apiRequest<LabReceipt>(receiptApiPath(id)),
});

export const createReceipt = (body: CreateLabReceiptBody) =>
  apiRequest<LabReceipt>('/api/lab-receipts', { method: 'POST', body });

export const updateReceipt = ({
  id,
  ...body
}: UpdateLabReceiptBody & { id: string }) =>
  apiRequest<LabReceipt>(receiptApiPath(id), { method: 'PUT', body });

export const deleteReceipt = ({ id, version }: LabReceipt) =>
  apiRequest(`${receiptApiPath(id)}?expectedVersion=${version}`, {
    method: 'DELETE',
  });
