import { cn } from 'cn';

import { focusClass } from '#/shared/lib/focus';

import { InfoPage } from './info-page';

const linkClass = cn('underline underline-offset-4', focusClass);

export function NotFoundPage() {
  return (
    <InfoPage title="Page not found" path="">
      <p>There is no page at this address.</p>
      <p>
        <a href="/" className={linkClass}>
          Go to the home page
        </a>{' '}
        or{' '}
        <a href="/support" className={linkClass}>
          get support
        </a>
        .
      </p>
    </InfoPage>
  );
}
