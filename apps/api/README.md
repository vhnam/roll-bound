# `@roll-bound/api`

The NestJS API. ESM only, tested with Vitest.

## Run

From this folder, or from the repository root with `pnpm --filter @roll-bound/api <script>`:

```bash
pnpm db:up         # Postgres and Mailpit in Docker (compose.yaml)
pnpm auth:migrate  # create or update the Better Auth tables
pnpm db:migrate    # apply the Drizzle migrations (the app's own tables)
pnpm start:dev
```

It listens on `PORT` from `.env`. `pnpm dev` at the root does not start the api, and the web app uses port 3000: use another `PORT` in `.env` (for example `PORT=4000`) to run both.

| Script                                     | Does                                            |
| ------------------------------------------ | ----------------------------------------------- |
| `pnpm start` / `start:dev` / `start:debug` | Run once / in watch mode / with the debugger    |
| `pnpm build`                               | Compile to `dist/`                              |
| `pnpm start:prod`                          | Run the compiled app (`node dist/main`)         |
| `pnpm test` / `test:watch`                 | Unit tests (`*.spec.ts` beside the code)        |
| `pnpm test:e2e`                            | End-to-end tests (`test/`), on the e2e database |
| `pnpm test:cov`                            | Unit tests with coverage                        |
| `pnpm type-check`                          | `tsc --noEmit`                                  |
| `pnpm db:up` / `db:down`                   | Start / stop Postgres and Mailpit               |
| `pnpm db:e2e:setup`                        | Create and migrate the e2e database             |
| `pnpm auth:migrate`                        | Apply the Better Auth schema to the database    |
| `pnpm user:set-role <email> <user\|admin>` | Change an account's role (the only way)         |
| `pnpm db:generate --name=<change>`         | Write a migration from the `*.table.ts` files   |
| `pnpm db:migrate`                          | Apply pending migrations in `migrations/`       |

Lint and format run from the repository root. `.oxlintrc.json` here holds this app's lint rules: unawaited promises are errors (`typescript/no-floating-promises`).

## Code

- `src/main.ts` creates the app; `src/app.module.ts` is the root module. `src/modules/health` (`HealthModule`) serves the public probes: `GET /health` (process up) and `GET /ready` (Postgres answers, via `@nestjs/terminus`; 503 otherwise and while shutting down).
- End-to-end tests never use the dev database. `scripts/with-e2e-db.ts` runs a command with `DATABASE_URL` set to the dev database's name plus `_e2e` (`roll_bound_e2e`); `pnpm test:e2e` and `pnpm start:e2e` (the api of the web's Playwright tests) go through it. Run `pnpm db:e2e:setup` once, and again after a migration; it also loads the mounts the tests use (`scripts/load-e2e-mounts.ts`). No other database gets catalog entries. Gear tests must insert a user's `role`: a database that Better Auth creates has no default for it.
- `src/core/database/database.module.ts` provides the `pg` pool (inject it with `@Inject(PG_POOL)`) and closes it on shutdown. `src/modules/auth/auth.factory.ts` builds Better Auth from it; `auth.cli.ts` is the entry for `pnpm auth:migrate`. Every route needs a session unless it is marked `@AllowAnonymous()`. `test/authorization.e2e-spec.ts` checks this with a test-only route: no session or a forged cookie gets 401, a signed-out session too. `test/session.e2e-spec.ts` moves a session's expiry to check renewal (a new cookie, unless `disableRefresh=true`) and expiry, and `auth.factory.spec.ts` checks the session cookie flags on https (`Secure`, `HttpOnly`, `SameSite=Lax`, `Path=/`, no `Domain`). Accounts have a `role` (`user` or `admin`, from `@roll-bound/contracts`), a Better Auth user field that clients cannot set (`input: false`). Admin routes live under `/api/admin/` and carry `@Roles(['admin'])`, without Better Auth's admin plugin, and `test/workspaces.e2e-spec.ts` shows the 401 and 403 cases. Do not enable the session cookie cache: a removed role would keep working. User-owned resources must check ownership in their service and test that another user gets 403 or 404.
- Controllers that serve a signed-in user's data take `@PrivateApi(<unavailable code>)` (`src/core/http/private-api.decorator.ts`): errors in the `{ code, message, fields? }` body (`ApiError`), Zod validation of every parameter that declares a `schema` (`INVALID_INPUT` with a reason per field path), `403 ORIGIN_DENIED` for a write whose `Origin` is not in `BETTER_AUTH_TRUSTED_ORIGINS`, a 503 with the given code when the database fails, and `Cache-Control: no-store`. It is scoped to those controllers, so `/ready` and Better Auth keep their own bodies. The routes have no global prefix: write `api/` in the controller path.
- Query the app's own tables with Drizzle: inject the database with `@InjectDrizzle() private readonly db: Database` (`Database` from `#/core/database/database.constants`). `DatabaseModule` builds it on the same `pg` pool, so there is one pool, and only `DatabaseModule` closes it; `test/database.e2e-spec.ts` checks both.
- Drizzle (`drizzle.config.ts`) migrates the app's own tables, declared in `src/modules/<feature>/*.table.ts`. After a change, run `pnpm db:generate --name=<change>`, read the generated `migrations/<timestamp>_<name>/migration.sql`, and commit it. Better Auth keeps its own tables (`pnpm auth:migrate`). Never run `drizzle-kit push`: it compares with the whole database and offers to drop the Better Auth tables. Every table has `created_at` and `updated_at`, and every table except `gear_id_reservations` has `deleted_at` for soft delete (`src/core/database/timestamps.ts`): deleting sets `deleted_at`, and every read, lock and update must filter `deleted_at IS NULL`. A unique key that a deleted row must not block is a partial unique index `WHERE deleted_at IS NULL`, as on `mount_names`. `gear_id_reservations` rows are never deleted: they stop a deleted item's ID from being created again. A table that references Better Auth's `user` gets its foreign key in a custom migration (`pnpm db:generate --custom --name=<change>`), as `owner-foreign-keys` does, because a Drizzle table can't reference a table Drizzle doesn't own. `pnpm test:e2e` needs the migrations applied.
- Relative imports have no extension (the SWC builder adds `.js`), and `import.meta.dirname` replaces `__dirname`.
- TypeScript stays on version 6: `nest build` needs the TypeScript compiler API, which version 7 does not have.

## Resources

- [NestJS documentation](https://docs.nestjs.com)
- [Deployment](https://docs.nestjs.com/deployment)

## Environment variables

Copy `.env.example` to `.env` and fill in every value. `src/core/config/env.ts` validates them, and the app stops on a missing or invalid one.

Browsers reach Better Auth only through the web app's auth proxy (`apps/web/src/shared/lib/auth-proxy.ts`), so `BETTER_AUTH_URL` is the **web app's** origin (locally `http://localhost:3000`), not the api's. Email links, OAuth callbacks and cookies then all belong to the web host. The Google OAuth client's redirect URI is `<web origin>/api/auth/callback/google`. In production `BETTER_AUTH_URL` must be https, or the app stops at start-up: Better Auth marks cookies `Secure` only on https.
