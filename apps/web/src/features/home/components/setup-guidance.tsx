'use client';

import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState } from 'react';

import type { FilmRoll } from '@roll-bound/contracts';
import { Badge } from '@roll-bound/ui/components/badge';
import { Button } from '@roll-bound/ui/components/button';

import { ListFrame } from '#/shared/components/list/list-frame';
import { ListLoadError } from '#/shared/components/list/list-load-error';
import { camerasQuery } from '#/shared/lib/cameras-query';

// Lasts until the page reloads, which signing out or switching account does.
let dismissedThisVisit = false;

/** Optional first-use steps, ticked from saved work. Gone once any roll was loaded. */
export function SetupGuidance({ rolls }: { rolls: FilmRoll[] }) {
  const translate = useTranslations('home');
  const [dismissed, setDismissed] = useState(dismissedThisVisit);
  const cameras = useQuery(camerasQuery);

  if (dismissed || rolls.some((roll) => roll.loading)) return null;
  // Without the cameras, a step could ask for one that is already saved.
  if (!cameras.data)
    return cameras.isError ? (
      <ListLoadError
        message={translate('setup.camerasFailed')}
        isRetrying={cameras.isRefetching}
        onRetry={() => void cameras.refetch()}
      />
    ) : null;

  const available = rolls.filter((roll) => roll.status === 'inStock');
  const addRolls = { href: '/film/rolls/new', label: translate('addRolls') };
  const steps = [
    {
      title: translate('setup.cameraStep'),
      done: cameras.data.some((camera) => camera.ownership === 'owned'),
      action: { href: '/gear/cameras/new', label: translate('addCamera') },
    },
    {
      title: translate('setup.rollsStep'),
      done: rolls.length > 0,
      action: addRolls,
    },
    {
      title: translate('setup.loadStep'),
      done: false,
      // The photographer picks the camera and confirms on the roll's own screen.
      action:
        available.length === 0
          ? addRolls
          : {
              href:
                available.length === 1
                  ? `/film/rolls/${available[0]!.id}`
                  : '/film/rolls',
              label: translate('setup.load'),
            },
    },
  ];

  return (
    <section aria-labelledby="setup-title">
      <ListFrame
        toolbar={
          <>
            <h2
              id="setup-title"
              className="px-2 py-1 font-heading text-sm font-medium"
            >
              {translate('setup.title')}
            </h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                dismissedThisVisit = true;
                setDismissed(true);
              }}
            >
              {translate('setup.dismiss')}
            </Button>
          </>
        }
      >
        <p className="border-b px-4 py-3 text-muted-foreground">
          {translate('setup.description')}
        </p>
        <ol className="flex flex-col divide-y">
          {steps.map(({ title, done, action }) => (
            <li
              key={title}
              className="flex min-h-12 items-center justify-between gap-4 px-4"
            >
              <span>{title}</span>
              {done ? (
                <Badge variant="secondary">{translate('setup.done')}</Badge>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  nativeButton={false}
                  render={<Link href={action.href} />}
                >
                  {action.label}
                </Button>
              )}
            </li>
          ))}
        </ol>
      </ListFrame>
    </section>
  );
}
