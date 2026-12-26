import { IconArrowRight } from '@tabler/icons-react';
import { cn } from 'cn';

import { Drawing } from '#/features/landing/components/drawing';
import {
  ContactSheet,
  NumberedFrame,
  Stamp,
} from '#/features/landing/components/film';

import {
  buttonClass,
  SiteFooter,
  SiteHeader,
  signUpUrl,
} from '#/shared/components/site-chrome';
import { SprocketDivider } from '#/shared/components/sprocket';

const JOBS = [
  {
    number: '01',
    label: 'Get ready',
    headline: 'Know what you can take out.',
    text: 'See your cameras, lenses and film stock before you head out. Missing a film? Add your own.',
    drawing: 'moments-captured',
  },
  {
    number: '02',
    label: 'Shoot',
    headline: 'Remember what is loaded.',
    text: 'Load a roll and it is marked Loaded. Unload it and it is marked Exposed.',
    drawing: 'photographer',
  },
  {
    number: '03',
    label: 'After the last frame',
    headline: 'Follow your film to the lab and back.',
    text: 'See which lab has each roll. Mark it Developed and note its scans. Your image files stay with you.',
    drawing: 'photo-album',
  },
] as const;

const ctaClass = cn(buttonClass({ size: 'lg' }), 'h-11 px-6 text-sm');

export function LandingPage() {
  return (
    <>
      <SiteHeader />

      <main>
        <section className="relative">
          {/* Film grain */}
          <svg
            aria-hidden
            className="pointer-events-none absolute inset-0 size-full mask-t-from-[calc(100%-6rem)] opacity-[0.07]"
          >
            <filter id="grain">
              <feTurbulence type="fractalNoise" baseFrequency="0.8" />
              <feColorMatrix type="saturate" values="0" />
            </filter>
            <rect width="100%" height="100%" filter="url(#grain)" />
          </svg>
          <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-4 px-4 py-16 text-center">
            <p className="text-sm text-muted-foreground">
              A logbook for film photographers
            </p>
            <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-6xl">
              Know where every roll is.
            </h1>
            <p className="max-w-xl text-sm/loose">
              Track every camera, lens and roll.
            </p>
            <a href={signUpUrl} className={cn(ctaClass, 'mt-4')}>
              Track your first roll
            </a>
            <div className="mt-8 w-full">
              <ContactSheet />
            </div>
          </div>
        </section>

        {JOBS.map(({ number, label, headline, text, drawing }) => (
          <section key={number}>
            <SprocketDivider />
            <div className="mx-auto grid max-w-5xl items-center gap-8 px-4 py-16 md:grid-cols-2">
              <div
                // Frames alternate sides.
                className={cn(number === '02' && 'md:order-last')}
              >
                <p className="text-xs font-bold tracking-widest uppercase">
                  {number} · {label}
                </p>
                <h2 className="mt-2 text-2xl font-bold text-balance sm:text-3xl">
                  {headline}
                </h2>
                <p className="mt-4 text-sm/loose text-pretty">{text}</p>
              </div>
              <NumberedFrame number={number}>
                <Drawing name={drawing} />
              </NumberedFrame>
            </div>
          </section>
        ))}

        <SprocketDivider />
        <section className="mx-auto flex max-w-3xl flex-col items-center gap-4 px-4 py-20 text-center">
          <Stamp>Your turn</Stamp>
          <h2 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">
            Your next roll starts here.
          </h2>
          <p className="text-sm/loose text-pretty">
            Add a camera and a film, then load your first roll.
          </p>
          <a href={signUpUrl} className={cn(ctaClass, 'group/cta mt-4')}>
            Get started
            <IconArrowRight
              aria-hidden
              className="transition-transform group-hover/cta:translate-x-1 group-focus-visible/cta:translate-x-1 motion-reduce:transition-none"
            />
          </a>
          <div className="mt-8 w-full max-w-lg">
            <NumberedFrame>
              <Drawing name="landscape-photographer" />
            </NumberedFrame>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
