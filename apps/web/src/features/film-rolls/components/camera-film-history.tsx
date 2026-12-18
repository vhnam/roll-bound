'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import type { CameraFilmSession, FilmRoll } from '@roll-bound/contracts';

import { FilmRollLoading } from '#/features/film-rolls/components/film-roll-loading';

import { useFormatDate } from '#/shared/components/details-card';
import { apiRequest } from '#/shared/lib/api-client';

export function CameraFilmHistory({ cameraId }: { cameraId: string }) {
  const translate = useTranslations('cameras.history');
  const formatDate = useFormatDate();
  const notRecorded = translate('notRecorded');
  const sessions = useQuery({
    queryKey: ['camera-sessions', cameraId],
    queryFn: () =>
      apiRequest<CameraFilmSession[]>(`/api/gear/cameras/${cameraId}/sessions`),
  });
  const rolls = useQuery({
    queryKey: ['film-rolls'],
    queryFn: () => apiRequest<FilmRoll[]>('/api/film-rolls'),
  });
  if (!sessions.data?.length) return null;
  return (
    <section className="space-y-2 rounded-md border p-4">
      <h2 className="font-semibold">{translate('title')}</h2>
      <ul>
        {sessions.data.map((session) => (
          <li key={session.id}>
            <Link className="underline" href={`/film/rolls/${session.rollId}`}>
              {session.rollTitle}
            </Link>
            {` · ${session.open ? translate('loaded') : translate('unloaded')}`}
            {` · ${translate('loadedOn', {
              date: session.loadedDate
                ? formatDate(session.loadedDate)
                : notRecorded,
            })}`}
            {!session.open &&
              ` · ${translate('unloadedOn', {
                date: session.unloadedDate
                  ? formatDate(session.unloadedDate)
                  : notRecorded,
              })}`}
            {session.open && (
              <>
                {' '}
                {` · ${translate('shootingIso', {
                  iso:
                    rolls.data?.find((roll) => roll.id === session.rollId)
                      ?.shootingIso ?? notRecorded,
                })}`}
              </>
            )}
            {session.open &&
              rolls.data?.find((roll) => roll.id === session.rollId) && (
                <FilmRollLoading
                  roll={rolls.data.find((roll) => roll.id === session.rollId)!}
                />
              )}
          </li>
        ))}
      </ul>
    </section>
  );
}
