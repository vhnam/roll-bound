# `@roll-bound/web`

The Next.js web app. It uses the shared components and styles from [`@roll-bound/ui`](../../packages/ui).

## Run

From the repository root:

```bash
pnpm --filter @roll-bound/web dev
```

The app runs at [http://localhost:3000](http://localhost:3000). `pnpm dev` at the root also starts it.

| Script            | Does                                   |
| ----------------- | -------------------------------------- |
| `pnpm dev`        | Development server                     |
| `pnpm build`      | Production build (includes type-check) |
| `pnpm start`      | Serve the production build             |
| `pnpm type-check` | `tsc --noEmit`                         |

Lint and format run from the repository root.

## Fonts

Fonts come from `@roll-bound/ui/lib/fonts` (shared with Storybook). `app/layout.tsx` puts `fontVariables` on `<html>`:

| Variable         | Font           | Used for                     |
| ---------------- | -------------- | ---------------------------- |
| `--font-sans`    | Geist Mono     | Body text                    |
| `--font-mono`    | JetBrains Mono | `font-mono`                  |
| `--font-heading` | Space Grotesk  | `h1`–`h6` and `font-heading` |

## UI components

Add a shadcn/ui component from the repository root:

```bash
pnpm dlx shadcn@latest add button -c apps/web
```

It is placed in `packages/ui/src/components`. Import it as `@roll-bound/ui/components/button`.

## Environment variables

Copy `.env.example` to `.env.local` and fill in every value. `lib/env.ts` validates them, and the app stops on a missing or invalid one.
