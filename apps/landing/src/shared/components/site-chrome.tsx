import { cn } from 'cn';

import { buttonVariants } from '@roll-bound/ui/components/button';

import { Brand } from '#/shared/components/brand';
import { SprocketDivider } from '#/shared/components/sprocket';
import { ThemeToggle } from '#/shared/components/theme-toggle';
import { env } from '#/shared/lib/env';
import { focusClass } from '#/shared/lib/focus';

export const signUpUrl = new URL('/auth/sign-up', env.NEXT_PUBLIC_WEB_URL).href;
const signInUrl = new URL('/auth/sign-in', env.NEXT_PUBLIC_WEB_URL).href;

export const buttonClass = (options?: Parameters<typeof buttonVariants>[0]) =>
  cn(buttonVariants(options), focusClass, 'motion-reduce:transition-none');

const FOOTER_LINKS = [
  { label: 'Sign in', href: signInUrl },
  { label: 'Sign up', href: signUpUrl },
  { label: 'Privacy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
  { label: 'Support', href: '/support' },
];

const footerLinkClass = cn(
  'inline-block py-3 underline-offset-4 hover:underline',
  focusClass
);

export function SiteHeader() {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 p-4 max-[22.5rem]:px-2">
      <a
        href="/"
        // The smaller logo keeps the name in view on the narrowest phones.
        className={cn('max-sm:py-1.5 max-[22.5rem]:[&_img]:size-6', focusClass)}
      >
        <Brand />
      </a>
      <div className="flex items-center gap-1 sm:gap-2">
        <ThemeToggle />
        <a
          href={signInUrl}
          className={cn(
            buttonClass({ variant: 'ghost' }),
            'max-sm:h-11 max-[22.5rem]:px-2'
          )}
        >
          Sign in
        </a>
        <a
          href={signUpUrl}
          className={cn(buttonClass(), 'max-sm:h-11 max-[22.5rem]:px-2')}
        >
          Sign up
        </a>
      </div>
    </header>
  );
}

export function SiteFooter({ currentPath }: { currentPath?: string }) {
  return (
    <>
      <SprocketDivider />
      <footer className="mx-auto flex w-full max-w-5xl flex-col items-center gap-2 px-4 py-12 text-center text-sm">
        <Brand />
        <p className="text-balance text-muted-foreground">
          Your film logbook, from shelf to scans.
        </p>
        <nav aria-label="Footer" className="mt-4">
          <ul className="flex flex-wrap justify-center gap-x-4 sm:gap-x-8">
            {FOOTER_LINKS.map(({ label, href }) => (
              <li key={href}>
                <a
                  href={href}
                  aria-current={href === currentPath ? 'page' : undefined}
                  className={cn(footerLinkClass, 'aria-[current]:underline')}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </footer>
    </>
  );
}
