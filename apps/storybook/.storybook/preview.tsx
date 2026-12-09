import addonA11y from '@storybook/addon-a11y';
import addonDocs from '@storybook/addon-docs';
import { definePreview } from '@storybook/nextjs-vite';

import { fontVariables } from '@roll-bound/ui/lib/fonts';
import { ThemeProvider } from '@roll-bound/ui/providers/theme-provider';

import '@roll-bound/ui/globals.css';

export default definePreview({
  addons: [addonA11y(), addonDocs()],
  globalTypes: {
    theme: {
      description: 'Theme',
      toolbar: {
        icon: 'paintbrush',
        items: [
          { value: 'light', title: 'Light' },
          { value: 'dark', title: 'Dark' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'light' },
  decorators: [
    // Fonts on <html>, so portals (dialogs, sheets, tooltips) get them too.
    // The toolbar theme is forced on the same ThemeProvider the apps use, which sets the `dark` class.
    (Story, { globals }) => {
      document.documentElement.classList.add(
        ...fontVariables.split(' '),
        'antialiased'
      );
      return (
        <ThemeProvider forcedTheme={globals.theme}>
          <Story />
        </ThemeProvider>
      );
    },
  ],
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
});
