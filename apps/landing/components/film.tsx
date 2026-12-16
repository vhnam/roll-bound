import { cn } from 'cn';
import type { PropsWithChildren } from 'react';

// Film details, all decoration: hidden from assistive technology.

const SPROCKETS =
  'bg-[repeating-linear-gradient(90deg,transparent_0_6px,var(--color-stone-400)_6px_14px,transparent_14px_20px)]';

const FRAMES = [
  'from-stone-300 to-stone-500',
  'from-stone-500 to-stone-700',
  'from-stone-200 to-stone-400',
  'from-stone-400 to-stone-600',
  'from-stone-600 to-stone-800',
  'from-stone-300 to-stone-600',
];

export function SprocketDivider() {
  return <div aria-hidden className={cn('h-2 w-full opacity-60', SPROCKETS)} />;
}

export function ContactSheet() {
  return (
    <div
      aria-hidden
      className="w-full space-y-2 bg-stone-900 p-2 text-[10px] text-stone-300 select-none"
    >
      {[0, 1, 2].map((strip) => (
        <div key={strip} className="space-y-1">
          <div className={cn('h-1.5', SPROCKETS)} />
          <div className="grid grid-cols-4 gap-1 sm:grid-cols-6">
            {[...FRAMES.slice(strip * 2), ...FRAMES.slice(0, strip * 2)].map(
              (tone, index) => (
                <div key={tone} className="max-sm:nth-[n+5]:hidden">
                  <div
                    className={cn(
                      'relative aspect-3/2 overflow-hidden bg-linear-to-b',
                      tone
                    )}
                  >
                    <div className="absolute bottom-0 h-1/3 w-full bg-stone-900/40 [clip-path:polygon(0_100%,0_60%,30%_10%,55%_70%,75%_35%,100%_80%,100%_100%)]" />
                    {strip === 1 && index === 2 && (
                      // The frame picked with a grease pencil.
                      <div className="absolute inset-0.5 -rotate-3 rounded-[50%] border-2 border-primary" />
                    )}
                  </div>
                  <p className="pt-0.5">{strip * FRAMES.length + index + 1}A</p>
                </div>
              )
            )}
          </div>
          <div className={cn('h-1.5', SPROCKETS)} />
        </div>
      ))}
    </div>
  );
}

export function NumberedFrame({
  number,
  children,
}: PropsWithChildren<{ number?: string }>) {
  return (
    <div className="w-full bg-stone-900 px-2 text-[10px] text-stone-300">
      <div aria-hidden className={cn('my-2 h-1.5', SPROCKETS)} />
      {/* A pale print in both themes, so a drawing's dark lines stay visible. */}
      <div className="bg-stone-100 p-4">{children}</div>
      <p aria-hidden className="flex justify-between py-1 select-none">
        <span>▸{number && ` ${number}`}</span>
        <span>ROLLBOUND 400</span>
      </p>
    </div>
  );
}

export function Stamp({ children }: PropsWithChildren) {
  return (
    <p className="-rotate-2 border-2 border-dashed border-primary px-3 py-1 text-xs font-bold tracking-widest uppercase">
      {children}
    </p>
  );
}
