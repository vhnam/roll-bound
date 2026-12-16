import { and, eq, isNull } from 'drizzle-orm';

import { visibleScope } from '#/core/database/catalog-scope';
import type { Transaction } from '#/core/database/database.constants';
import { invalidInput } from '#/core/http/api-error';

import { scanners } from './scanners.table';

/** Validate a scanner reference inside the transaction that writes it. A null
 * owner limits public labs to public scanners. The share lock prevents an
 * archive from racing the write. */
export async function assertScannerChoice(
  transaction: Transaction,
  ownerId: string | null,
  field: string,
  scannerId: string,
  currentScannerId?: string | null
) {
  const [scanner] = await transaction
    .select({ status: scanners.status })
    .from(scanners)
    .where(
      and(
        eq(scanners.id, scannerId),
        isNull(scanners.deletedAt),
        visibleScope(scanners, ownerId)
      )
    )
    .for('share');
  if (
    !scanner ||
    (scanner.status !== 'active' && scannerId !== currentScannerId)
  )
    throw invalidInput({ [field]: 'Choose an available scanner.' });
}
