'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';

import type { CameraFilmSession } from '@roll-bound/contracts';

import { apiRequest } from '#/shared/lib/api-client';

export function CameraFilmHistory({ cameraId }: { cameraId: string }) {
  const sessions = useQuery({
    queryKey: ['camera-sessions', cameraId],
    queryFn: () =>
      apiRequest<CameraFilmSession[]>(`/api/gear/cameras/${cameraId}/sessions`),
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
          </li>
        ))}
      </ul>
    </section>
  );
}
