import { cn } from 'cn';
import type { PropsWithChildren } from 'react';

import { SiteFooter, SiteHeader } from '#/shared/components/site-chrome';
import { SprocketDivider } from '#/shared/components/sprocket';
import { env } from '#/shared/lib/env';
import { focusClass } from '#/shared/lib/focus';

export const supportEmail = env.NEXT_PUBLIC_SUPPORT_EMAIL;

export function EmailLink() {
  return (
    <a
      href={`mailto:${supportEmail}`}
      className={cn('wrap-anywhere underline underline-offset-4', focusClass)}
    >
      {supportEmail}
    </a>
  );
}

const longDate = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'long',
  timeZone: 'UTC',
});

// Each section is numbered like a frame, in the gutter beside its heading.
const sectionsClass = cn(
  '[counter-reset:section] has-[h2]:pl-12',
  '[&_h2]:relative [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-balance [&_h2]:[counter-increment:section]',
  '[&_h2]:before:absolute [&_h2]:before:-left-12 [&_h2]:before:text-sm [&_h2]:before:font-normal [&_h2]:before:text-muted-foreground [&_h2]:before:content-[counter(section,decimal-leading-zero)]',
  '[&_li]:mt-2 [&_li]:text-pretty [&_p]:mt-3 [&_p]:text-pretty [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5'
);

export function InfoPage({
  title,
  path,
  updated,
  children,
}: PropsWithChildren<{ title: string; path: string; updated?: string }>) {
  return (
    // A short page still puts the footer at the bottom of the window.
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl grow px-4 pt-8 pb-16 text-sm/loose">
        <header className="mb-8 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">
            {title}
          </h1>
          {updated && (
            <p className="mt-3 text-muted-foreground">
              Last updated:{' '}
              <time dateTime={updated}>
                {longDate.format(new Date(updated))}
              </time>
            </p>
          )}
        </header>
        <SprocketDivider />
        <div className={cn('mt-8', sectionsClass)}>{children}</div>
      </main>
      <SiteFooter currentPath={path} />
    </div>
  );
}
