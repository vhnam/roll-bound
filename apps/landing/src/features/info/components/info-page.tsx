import type { PropsWithChildren } from 'react';

import { SiteFooter, SiteHeader } from '#/shared/components/site-chrome';
import { env } from '#/shared/lib/env';

export const supportEmail = env.NEXT_PUBLIC_SUPPORT_EMAIL;

export function EmailLink() {
  return (
    <a href={`mailto:${supportEmail}`} className="underline underline-offset-4">
      {supportEmail}
    </a>
  );
}

export function InfoPage({
  title,
  children,
}: PropsWithChildren<{ title: string }>) {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 pt-8 pb-16 text-sm/loose [&_h2]:mt-10 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-bold [&_li]:mt-2 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
        <h1 className="text-4xl font-bold tracking-tight text-balance">
          {title}
        </h1>
        {children}
      </main>
      <SiteFooter />
    </>
  );
}
