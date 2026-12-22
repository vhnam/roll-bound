import { cn } from 'cn';

export const SPROCKETS =
  'bg-[repeating-linear-gradient(90deg,transparent_0_6px,var(--color-stone-400)_6px_14px,transparent_14px_20px)]';

export function SprocketDivider() {
  return <div aria-hidden className={cn('h-2 w-full opacity-60', SPROCKETS)} />;
}
