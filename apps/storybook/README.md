# `@roll-bound/storybook`

Storybook for the UI components, on the Next.js (Vite) framework. It depends on [`@roll-bound/ui`](../../packages/ui).

## Run

From the repository root:

```bash
pnpm --filter @roll-bound/storybook storybook
```

Storybook runs at [http://localhost:6006](http://localhost:6006).

| Script                 | Does                                          |
| ---------------------- | --------------------------------------------- |
| `pnpm storybook`       | Storybook dev server on port 6006             |
| `pnpm build-storybook` | Static Storybook build in `storybook-static/` |
| `pnpm type-check`      | `tsc --noEmit`                                |

Lint and format run from the repository root.

## Stories and tests

- Stories live in `src/**/*.stories.tsx` (for example `src/stories/button.stories.tsx` for the shared Button), and docs pages in `src/**/*.mdx`. Configuration is in `.storybook/`.
- `@storybook/addon-vitest` runs stories as tests in a headless Chromium through Playwright (`vitest.config.ts`). Install the browser once with `pnpm --filter @roll-bound/storybook exec playwright install chromium`.
- The toolbar has a Light / Dark theme menu. Stories are wrapped in the shared `ThemeProvider` from `@roll-bound/ui`, with the toolbar choice forced on it, so the `dark` class works the same way as in the apps.
- Stories load `@roll-bound/ui/globals.css` and the shared fonts from `@roll-bound/ui/lib/fonts` (`.storybook/preview.tsx`). Tailwind CSS runs through `@tailwindcss/vite` (`.storybook/main.ts`).
