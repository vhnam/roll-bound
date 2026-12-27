# `@roll-bound/landing`

The Next.js landing page. It uses the shared components, styles and fonts from [`@roll-bound/ui`](../../packages/ui), like the web app.

## Run

From the repository root:

```bash
pnpm --filter @roll-bound/landing dev
```

The page runs at [http://localhost:8080](http://localhost:8080). `pnpm dev` at the root also starts it, next to the web app on port 3000.

| Script               | Does                                                                                            |
| -------------------- | ----------------------------------------------------------------------------------------------- |
| `pnpm dev`           | Development server on port 8080                                                                 |
| `pnpm build`         | Production build (includes type-check)                                                          |
| `pnpm start`         | Serve the production build on port 8080                                                         |
| `pnpm type-check`    | `tsc --noEmit`                                                                                  |
| `pnpm check:bundles` | Builds for production and fails when `drawing.tsx` reaches a browser chunk (needs `.env.local`) |

Lint and format run from the repository root.

## UI components

Add a shadcn/ui component from the repository root:

```bash
pnpm dlx shadcn@latest add button -c apps/landing
```

It is placed in `packages/ui/src/components`. Import it as `@roll-bound/ui/components/button`.

## Environment variables

Copy `.env.example` to `.env.local` and fill in every value; only `NEXT_PUBLIC_SITE_URL` may stay empty. `src/shared/lib/env.ts` validates them, and the app stops on a missing or invalid one.

| Variable                    | Holds                                                           |
| --------------------------- | --------------------------------------------------------------- |
| `PORT`                      | Port of the landing page                                        |
| `NODE_ENV`                  | `development`, `test` or `production`                           |
| `NEXT_DIST_DIR`             | Next.js build folder, `.next` (the boundary check uses its own) |
| `NEXT_PUBLIC_SITE_URL`      | Origin of this site, for the share image (optional)             |
| `NEXT_PUBLIC_WEB_URL`       | Origin of the web app, such as http://localhost:3000            |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Address shown on the privacy and support pages                  |

## Drawings

The illustrations are [unDraw](https://undraw.co) drawings. Download each one by hand (the license forbids automated downloading) with the default accent color `#6c63ff`. The page replaces the accent with the `primary` token and the cool greys with warm palette steps. Save it in `public/illustrations/`:

| File                         | unDraw drawing         |
| ---------------------------- | ---------------------- |
| `moments-captured.svg`       | Moments Captured       |
| `photographer.svg`           | Photographer           |
| `photo-album.svg`            | Photo album            |
| `landscape-photographer.svg` | Landscape photographer |

The files are read at build time and inlined, so rebuild after you add one. The build fails if a file is missing.
