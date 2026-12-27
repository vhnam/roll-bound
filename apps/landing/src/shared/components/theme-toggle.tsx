'use client';

import { IconMoon, IconSun } from '@tabler/icons-react';
import { cn } from 'cn';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';

import { Button } from '@roll-bound/ui/components/button';
import { withThemeTransition } from '@roll-bound/ui/providers/theme-provider';

import { focusClass } from '#/shared/lib/focus';

const subscribe = () => () => {};

export function ThemeToggle() {
  const { resolvedTheme, systemTheme, setTheme } = useTheme();
  // The theme is known only in the browser: the server's HTML names no target.
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
  const next = resolvedTheme === 'dark' ? 'light' : 'dark';

  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn(focusClass, 'motion-reduce:transition-none max-sm:size-11')}
      aria-label={isClient ? `Switch to ${next} theme` : 'Switch theme'}
      // Choosing the device's own theme goes back to following the device.
      onClick={() =>
        withThemeTransition(() =>
          setTheme(next === systemTheme ? 'system' : next)
        )
      }
    >
      {/* CSS picks the icon, so it is right before the page hydrates. */}
      <IconMoon aria-hidden className="dark:hidden" />
      <IconSun aria-hidden className="hidden dark:block" />
    </Button>
  );
}
