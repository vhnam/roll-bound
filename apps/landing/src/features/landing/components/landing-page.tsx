import { cn } from 'cn';

import { buttonVariants } from '@roll-bound/ui/components/button';

import { Drawing } from '#/features/landing/components/drawing';
import {
  ContactSheet,
  NumberedFrame,
  SprocketDivider,
  Stamp,
} from '#/features/landing/components/film';
import { ThemeToggle } from '#/features/landing/components/theme-toggle';

import { env } from '#/shared/lib/env';

const signUpUrl = new URL('/auth/sign-up', env.NEXT_PUBLIC_WEB_URL).href;
const signInUrl = new URL('/auth/sign-in', env.NEXT_PUBLIC_WEB_URL).href;

const JOBS = [
  {
    number: '01',
    label: 'Get ready',
    headline: 'Know what you can take out.',
    text: 'Keep lists of your cameras and lenses, with their mounts, and see which rolls are in stock before you leave. If your film is not in the catalog, add it as a personal stock.',
    drawing: 'moments-captured',
  },
  {
    number: '02',
    label: 'Shoot',
    headline: 'Remember what is loaded.',
    text: 'Load a roll into a camera and it is marked Loaded. Unload it and it is marked Exposed, so you do not mix up fresh film with shot film.',
    drawing: 'photographer',
  },
  {
    number: '03',
    label: 'After the last frame',
    headline: 'Follow your film to the lab and back.',
    text: 'Record which lab has each roll and mark it Developed when it is done. Note its scans and the scanner used. Rollbound keeps that record, not the image files.',
    drawing: 'photo-album',
  },
] as const;

const buttonClass = (options?: Parameters<typeof buttonVariants>[0]) =>
  cn(buttonVariants(options), 'motion-reduce:transition-none');

const ctaClass = cn(buttonClass({ size: 'lg' }), 'h-11 px-6 text-sm');

export function LandingPage() {
  return (
    <>
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-2 p-4">
        <span className="font-heading font-bold">Rollbound</span>
        <div className="flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          <a href={signInUrl} className={buttonClass({ variant: 'ghost' })}>
            Open app
          </a>
          <a href={signUpUrl} className={buttonClass()}>
            Get started
          </a>
        </div>
      </header>

      <main>
        <section className="relative">
          {/* Film grain */}
          <svg
            aria-hidden
            className="pointer-events-none absolute inset-0 size-full opacity-[0.07]"
          >
            <filter id="grain">
              <feTurbulence type="fractalNoise" baseFrequency="0.8" />
              <feColorMatrix type="saturate" values="0" />
            </filter>
            <rect width="100%" height="100%" filter="url(#grain)" />
          </svg>
          <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-6 px-4 py-16 text-center">
            <p className="text-sm text-muted-foreground">
              A logbook for film photographers
            </p>
            <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-6xl">
              Know where every roll is.
            </h1>
            <p className="max-w-xl text-sm/loose">
              Keep track of your gear and film, from the shelf to the camera to
              the lab.
            </p>
            <a href={signUpUrl} className={ctaClass}>
              Get started
            </a>
            <Stamp>Mobile app coming soon</Stamp>
            <ContactSheet />
          </div>
        </section>

        {JOBS.map(({ number, label, headline, text, drawing }) => (
          <section key={number}>
            <SprocketDivider />
            <div className="mx-auto grid max-w-5xl items-center gap-8 px-4 py-16 md:grid-cols-2">
              <div
                className={cn(
                  'space-y-4',
                  // Frames alternate sides.
                  number === '02' && 'md:order-last'
                )}
              >
                <p className="text-xs font-bold tracking-widest uppercase">
                  {number} · {label}
                </p>
                <h2 className="text-2xl font-bold text-balance sm:text-3xl">
                  {headline}
                </h2>
                <p className="text-sm/loose">{text}</p>
              </div>
              <NumberedFrame number={number}>
                <Drawing name={drawing} />
              </NumberedFrame>
            </div>
          </section>
        ))}

        <SprocketDivider />
        <section className="mx-auto grid max-w-5xl items-center gap-8 px-4 py-16 md:grid-cols-2">
          <div className="flex flex-col items-start gap-6">
            <h2 className="text-3xl font-bold text-balance">
              Your next roll starts here.
            </h2>
            <a href={signUpUrl} className={ctaClass}>
              Load your first roll
            </a>
          </div>
          <NumberedFrame>
            <Drawing name="landscape-photographer" />
          </NumberedFrame>
        </section>
      </main>

      <SprocketDivider />
      <footer className="mx-auto max-w-5xl p-4 text-xs text-muted-foreground">
        Rollbound · A logbook for analog film photography
      </footer>
    </>
  );
}
