'use client';

import Link from 'next/link';

import { Button } from '@roll-bound/ui/components/button';
import { RichTextView } from '@roll-bound/ui/composed/rich-text-editor';

import { FilmRollDelete } from '#/features/film-rolls/components/film-roll-delete';
import { FilmRollDiscard } from '#/features/film-rolls/components/film-roll-discard';
import { FilmRollLoading } from '#/features/film-rolls/components/film-roll-loading';
import { useRoll } from '#/features/film-rolls/hooks/use-film-rolls';
import {
  expiryLabel,
  expiryStatus,
} from '#/features/film-rolls/lib/film-roll-inventory';
import { filmRollTitle } from '#/features/film-rolls/lib/film-roll-title';

export function FilmRollDetails({ id }: { id: string }) {
  const query = useRoll(id);
  if (query.isLoading) return <p>Loading roll…</p>;
  if (!query.data) return <p>Roll not found.</p>;
  const roll = query.data;
  return (
    <main className="space-y-4">
      <h1 className="text-2xl font-semibold">{filmRollTitle(roll)}</h1>
      <p>
        {roll.shortId} ·{' '}
        {
          (
            {
              inStock: 'In stock',
              loaded: 'Loaded',
              exposed: 'Exposed',
              sentToLab: 'Sent to lab',
              developed: 'Developed',
              discarded: 'Discarded',
            } as const
          )[roll.status]
        }{' '}
        {roll.stock.status === 'archived' && '· Stock archived'}
      </p>
      <Link href={`/film/stocks/${roll.stock.id}`}>View film stock</Link>
      <dl className="grid max-w-xl grid-cols-2 gap-3 rounded-md border p-4">
        <dt>Exposure capacity</dt>
        <dd>{roll.exposureCapacity ?? 'Not recorded'}</dd>
        <dt>Date received</dt>
        <dd>{roll.receivedDate ?? 'Not recorded'}</dd>
        <dt>Where you got it</dt>
        <dd>{roll.source ?? 'Not recorded'}</dd>
        <dt>Price per roll</dt>
        <dd>
          {roll.purchasePrice
            ? `${roll.purchasePrice.amount} ${roll.purchasePrice.currency}`
            : 'Not recorded'}
        </dd>
        <dt>Expiry</dt>
        <dd>
          {expiryLabel(roll)}
          {expiryStatus(roll) === 'expired' && ' · Expired'}
          {expiryStatus(roll) === 'expiresSoon' && ' · Expires soon'}
        </dd>
        <dt>Shooting ISO</dt>
        <dd>{roll.shootingIso ?? 'Not recorded'}</dd>
        <dt>Development process</dt>
        <dd>{roll.process ?? 'Not recorded'}</dd>
        <dt>Notes</dt>
        <dd className="whitespace-pre-wrap">
          {roll.notes ? <RichTextView value={roll.notes} /> : 'Not recorded'}
        </dd>
      </dl>
      {roll.loading && (
        <dl>
          <dt>Camera</dt>
          <dd>
            <Link
              className="underline"
              href={`/gear/cameras/${roll.loading.cameraId}`}
            >
              {roll.loading.cameraTitle}
            </Link>
          </dd>
          <dt>Exposed frames</dt>
          <dd>{roll.loading.exposedFrames ?? 'Not recorded'}</dd>
        </dl>
      )}
      <FilmRollLoading roll={roll} />
      <FilmRollDiscard roll={roll} />
      <div className="flex gap-3">
        <Button
          nativeButton={false}
          render={<Link href={`/film/rolls/${id}/edit`} />}
        >
          Edit
        </Button>
        <FilmRollDelete roll={roll} leaveAfter />
      </div>
    </main>
  );
}
