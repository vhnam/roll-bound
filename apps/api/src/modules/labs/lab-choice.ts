import { and, eq, isNull } from 'drizzle-orm';

import { visibleScope } from '#/core/database/catalog-scope';
import type { Transaction } from '#/core/database/database.constants';
import { invalidInput } from '#/core/http/api-error';

import { labs } from './labs.table';

/** The roll field that names the lab: the development lab, or a scan's lab. */
export type LabChoicePath =
  | 'developmentLabId'
  | 'labId'
  | `scans.${number}.labId`;

/**
 * Refuses a lab that a record cannot name: a missing lab, another account's
 * personal lab, or an archived lab that is not already the record's lab
 * (`currentLabId`). Roll writes call it for `developmentLabId` and each scan's
 * `labId`, inside their transaction; the lock keeps the lab from being
 * archived before the write commits.
 */
export async function assertLabChoice(
  transaction: Transaction,
  ownerId: string,
  field: LabChoicePath,
  labId: string,
  currentLabId?: string | null
) {
  const [lab] = await transaction
    .select({ status: labs.status })
    .from(labs)
    .where(
      and(
        eq(labs.id, labId),
        isNull(labs.deletedAt),
        visibleScope(labs, ownerId)
      )
    )
    .for('share');
  if (!lab || (lab.status !== 'active' && labId !== currentLabId))
    throw invalidInput({ [field]: 'Choose an available lab.' });
}
