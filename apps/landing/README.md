# `@roll-bound/landing`

The Next.js landing page. It uses the shared components, styles and fonts from [`@roll-bound/ui`](../../packages/ui), like the web app.

## Run

From the repository root:

```bash
pnpm --filter @roll-bound/landing dev
```

The page runs at [http://localhost:8080](http://localhost:8080). `pnpm dev` at the root also starts it, next to the web app on port 3000.

| Script            | Does                                    |
| ----------------- | --------------------------------------- |
| `pnpm dev`        | Development server on port 8080         |
| `pnpm build`      | Production build (includes type-check)  |
| `pnpm start`      | Serve the production build on port 8080 |
| `pnpm type-check` | `tsc --noEmit`                          |

Lint and format run from the repository root.

## UI components

Add a shadcn/ui component from the repository root:

```bash
pnpm dlx shadcn@latest add button -c apps/landing
```

It is placed in `packages/ui/src/components`. Import it as `@roll-bound/ui/components/button`.

## Environment variables

Copy `.env.example` to `.env.local` and fill in every value. `lib/env.ts` validates them, and the app stops on a missing or invalid one.
