# `@roll-bound/api`

The NestJS API. ESM only, tested with Vitest.

## Run

From this folder, or from the repository root with `pnpm --filter @roll-bound/api <script>`:

```bash
pnpm start:dev
```

It listens on `PORT` from `.env`. `pnpm dev` at the root does not start the api, and the web app uses port 3000: use another `PORT` in `.env` (for example `PORT=4000`) to run both.

| Script                                     | Does                                         |
| ------------------------------------------ | -------------------------------------------- |
| `pnpm start` / `start:dev` / `start:debug` | Run once / in watch mode / with the debugger |
| `pnpm build`                               | Compile to `dist/`                           |
| `pnpm start:prod`                          | Run the compiled app (`node dist/main`)      |
| `pnpm test` / `test:watch`                 | Unit tests (`*.spec.ts` beside the code)     |
| `pnpm test:e2e`                            | End-to-end tests (`test/`)                   |
| `pnpm test:cov`                            | Unit tests with coverage                     |
| `pnpm type-check`                          | `tsc --noEmit`                               |

Lint and format run from the repository root. `.oxlintrc.json` here holds this app's lint rules: unawaited promises are errors (`typescript/no-floating-promises`).

## Code

- `src/main.ts` creates the app; `src/app.module.ts` is the root module. `AppController` and `AppService` are samples.
- Relative imports end in `.js`, and `import.meta.dirname` replaces `__dirname`.
- TypeScript stays on version 6: `nest build` needs the TypeScript compiler API, which version 7 does not have.

## Resources

- [NestJS documentation](https://docs.nestjs.com)
- [Deployment](https://docs.nestjs.com/deployment)

## Environment variables

Copy `.env.example` to `.env` and fill in every value. `src/core/config/env.ts` validates them, and the app stops on a missing or invalid one.
