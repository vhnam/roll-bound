import { cn } from 'cn';

import { buttonVariants } from '@roll-bound/ui/components/button';

import { Brand } from '#/shared/components/brand';
import { SprocketDivider } from '#/shared/components/sprocket';
import { ThemeToggle } from '#/shared/components/theme-toggle';
import { env } from '#/shared/lib/env';

export const signUpUrl = new URL('/auth/sign-up', env.NEXT_PUBLIC_WEB_URL).href;
const signInUrl = new URL('/auth/sign-in', env.NEXT_PUBLIC_WEB_URL).href;

export const buttonClass = (options?: Parameters<typeof buttonVariants>[0]) =>
  cn(buttonVariants(options), 'motion-reduce:transition-none');

const FOOTER_LINKS = [
  { label: 'Sign in', href: signInUrl },
  { label: 'Sign up', href: signUpUrl },
  { label: 'Privacy', href: '/privacy' },
  { label: 'Support', href: '/support' },
];

const footerLinkClass =
  'inline-block py-3 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-foreground';

export function SiteHeader() {
  return (
    <header className="mx-auto flex max-w-5xl items-center justify-between gap-2 p-4">
      <a href="/">
        <Brand />
      </a>
      <div className="flex items-center gap-1 sm:gap-2">
        <ThemeToggle />
        <a
          href={signInUrl}
          className={cn(buttonClass({ variant: 'ghost' }), 'max-sm:h-11')}
        >
          Sign in
        </a>
        <a href={signUpUrl} className={cn(buttonClass(), 'max-sm:h-11')}>
          Sign up
        </a>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <>
      <SprocketDivider />
      <footer className="mx-auto flex max-w-5xl flex-col items-center gap-2 px-4 py-12 text-center text-sm">
        <Brand />
        <p className="text-muted-foreground">
          Your film logbook, from shelf to scans.
        </p>
        <nav aria-label="Footer" className="mt-4">
          <ul className="flex flex-wrap justify-center gap-x-6 sm:gap-x-8">
            {FOOTER_LINKS.map(({ label, href }) => (
              <li key={href}>
                <a href={href} className={footerLinkClass}>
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
