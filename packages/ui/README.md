# `@roll-bound/ui`

Shared UI for the apps: shadcn/ui components on Base UI, the Tailwind CSS theme and the PostCSS config. Apps use the source directly; this package has no build step.

## Exports

| Import                             | What it is                                               |
| ---------------------------------- | -------------------------------------------------------- |
| `@roll-bound/ui/globals.css`       | Tailwind CSS, theme tokens (light and dark), base styles |
| `@roll-bound/ui/postcss.config`    | PostCSS config with Tailwind CSS                         |
| `@roll-bound/ui/components/<name>` | shadcn components only, from `src/components`            |
| `@roll-bound/ui/composed/<name>`   | Our own components, from `src/composed`                  |
| `@roll-bound/ui/providers/<name>`  | React providers, from `src/providers` (`theme-provider`) |
| `@roll-bound/ui/hooks/<name>`      | Hooks, from `src/hooks`                                  |
| `@roll-bound/ui/lib/fonts`         | The app fonts (`next/font`) and `fontVariables`          |

Class names are merged with `cn` from the [`cn`](https://www.npmjs.com/package/cn) package.

## Using it in an app

1. Add `"@roll-bound/ui": "workspace:*"` to the app's dependencies.
2. Import `@roll-bound/ui/globals.css` once, in the root layout.
3. Re-export the PostCSS config in the app's `postcss.config.ts`:

   ```ts
   export { default } from '@roll-bound/ui/postcss.config';
   ```

4. Put `fontVariables` from `@roll-bound/ui/lib/fonts` on an element that wraps the app, such as `<html>`. It fills the font variables the theme reads: `--font-sans` (body text, Geist Mono), `--font-mono` (JetBrains Mono) and `--font-heading` (`h1`–`h6`, Space Grotesk). Change fonts in `src/lib/fonts.ts` only.

5. Wrap the app in `ThemeProvider` from `@roll-bound/ui/providers/theme-provider`. It sets the `dark` class on `<html>` from the system setting or the user's choice (`next-themes`), and pressing `D` toggles light and dark. The app must also depend on `next-themes`.

A Next.js app also needs `transpilePackages: ['@roll-bound/ui']` in `next.config.ts`.

## Adding components

Run from the repository root:

```bash
pnpm dlx shadcn@latest add <component> -c apps/web
```

The component is written to `src/components` here.
