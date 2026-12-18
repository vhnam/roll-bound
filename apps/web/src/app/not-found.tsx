import { getTranslations } from 'next-intl/server';
import Link from 'next/link';

import { Button } from '@roll-bound/ui/components/button';

/** Also what a `user` sees at an admin address, so the page never confirms that it exists. */
export default async function NotFound() {
  const translate = await getTranslations('notFound');
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="font-heading text-lg">{translate('title')}</h1>
      <p className="text-sm text-muted-foreground">
        {translate('description')}
      </p>
      <Button nativeButton={false} render={<Link href="/" />}>
        {translate('home')}
      </Button>
    </main>
  );
}
