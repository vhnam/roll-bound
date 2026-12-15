'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';

import type { CameraFilmSession, FilmRoll } from '@roll-bound/contracts';

import { FilmRollLoading } from '#/features/film-rolls/components/film-roll-loading';

import { apiRequest } from '#/shared/lib/api-client';

export function CameraFilmHistory({ cameraId }: { cameraId: string }) {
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
      <h2 className="font-semibold">Film history</h2>
      <ul>
        {sessions.data.map((session) => (
          <li key={session.id}>
            <Link className="underline" href={`/film/rolls/${session.rollId}`}>
              {session.rollTitle}
            </Link>
            {session.open ? ' · Loaded' : ' · Unloaded'}
            {' · Loaded: '}
            {session.loadedDate ?? 'Not recorded'}
            {!session.open && (
              <> · Unloaded: {session.unloadedDate ?? 'Not recorded'}</>
            )}
            {session.open && (
              <>
                {' '}
                · Shooting ISO:{' '}
                {rolls.data?.find((roll) => roll.id === session.rollId)
                  ?.shootingIso ?? 'Not recorded'}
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
