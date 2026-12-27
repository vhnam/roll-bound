import { cn } from 'cn';
import type { PropsWithChildren } from 'react';

import { SiteFooter, SiteHeader } from '#/shared/components/site-chrome';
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

export function InfoPage({
  title,
  path,
  children,
}: PropsWithChildren<{ title: string; path: string }>) {
  return (
    // A short page still puts the footer at the bottom of the window.
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl grow px-4 pt-8 pb-16 text-sm/loose [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-bold [&_li]:mt-2 [&_li]:text-pretty [&_p]:mt-3 [&_p]:text-pretty [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
        <h1 className="text-4xl font-bold tracking-tight text-balance">
          {title}
        </h1>
        {children}
      </main>
      <SiteFooter currentPath={path} />
    </div>
  );
}
