import Link from 'next/link';

import { Button } from '@roll-bound/ui/components/button';

/** Also what a `user` sees at an admin address, so the page never confirms that it exists. */
export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="font-heading text-lg">Page not found</h1>
      <p className="text-sm text-muted-foreground">
        This page does not exist, or you cannot open it.
      </p>
      <Button nativeButton={false} render={<Link href="/" />}>
        Go to Home
      </Button>
    </main>
  );
}
