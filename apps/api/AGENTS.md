# AGENTS.md

The root `AGENTS.md` rules apply here too. Before you add a route, table or controller, read the Code section of `README.md`.

## Tech stack

- NestJS (ESM) on Express, built with SWC
- PostgreSQL with Drizzle
- Better Auth
- `@nestjs/mail` and `@nestjs/terminus`
- zod and `@roll-bound/contracts`
- Vitest and Supertest

## NestJS

This version of NestJS is likely newer than what you know. https://docs.nestjs.com/llms.txt indexes its documentation. Before you add a library or write your own, check for a first-party `@nestjs/*` package there.

The official NestJS agent skills are installed, and updated, with `pnpm dlx @nestjs/skills add --agent all`, run in `apps/api`.

## Code

- The app is ESM. Import across folders with `#/` (`#/core/config/env`), never `../`. Same-folder imports stay relative (`./auth.factory`). Write imports without an extension.
- Use `import.meta.dirname`, not `__dirname`, and `vi.fn()`, not `jest.fn()`.
- Await every promise, or mark it with `void`.
- Inject the `pg` pool as `PG_POOL`, or Drizzle with `@InjectDrizzle()`. Never create another pool.
- Every route needs a session unless it is marked `@AllowAnonymous()`.
- Keep each feature's mail classes in its own `mails/` folder.

## Database

- Declare the app's tables in `<feature>/*.table.ts`, then run `pnpm db:generate --name=<change>` and `pnpm db:migrate`. Never run `drizzle-kit push`: it offers to drop the Better Auth tables.
- Delete softly: set `deleted_at`, and filter `deleted_at IS NULL` in every read, lock and update.
- Run `pnpm auth:migrate` after you change the auth config.

## Tests

Do what the task says about testing. When it says nothing, cover the behavior you change with focused tests rather than broad e2e suites.

## Production data

Telemetry through [NestJS Observe](https://observe.nestjs.com) is not set up. `pnpm dlx @nestjs/observe link` sets it up.
