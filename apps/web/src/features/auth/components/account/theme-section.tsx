'use client';

import {
  IconDeviceDesktop,
  IconDeviceDesktopFilled,
  IconMoon,
  IconMoonFilled,
  IconSun,
  IconSunFilled,
} from '@tabler/icons-react';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';

import { Button } from '@roll-bound/ui/components/button';
import { withThemeTransition } from '@roll-bound/ui/providers/theme-provider';

// The filled icon marks the choice too, so color is not the only cue.
const THEMES = [
  { value: 'light', label: 'Light', icon: IconSun, filled: IconSunFilled },
  { value: 'dark', label: 'Dark', icon: IconMoon, filled: IconMoonFilled },
  {
    value: 'system',
    label: 'System',
    icon: IconDeviceDesktop,
    filled: IconDeviceDesktopFilled,
  },
];

const subscribe = () => () => {};

export function ThemeSection() {
  const { theme, setTheme } = useTheme();
  // The choice is known only in the browser: mark none in the server's HTML.
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  return (
    <div role="group" aria-label="Theme" className="grid grid-cols-3 gap-2">
      {THEMES.map(({ value, label, icon, filled }) => {
        const selected = isClient && theme === value;
        const Icon = selected ? filled : icon;
        return (
          <Button
            key={value}
            variant={selected ? 'default' : 'outline'}
            // Every state keeps the outline variant's border.
            className="border-border dark:border-input"
            aria-pressed={selected}
            onClick={() => withThemeTransition(() => setTheme(value))}
          >
            <Icon data-icon="inline-start" />
            {label}
          </Button>
        );
      })}
    </div>
  );
}
