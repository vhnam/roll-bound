# Coding standard

These rules apply to every app and package. Each app or package adds its own in its `AGENTS.md` and `README.md`.

## Dependencies

- Use pnpm only, with `pnpm dlx` for one-off CLIs. Do not commit another package manager's lockfile.
- Use exact versions. Do not use `^` or `~`.
- Put a version in `catalog:` in `pnpm-workspace.yaml` when more than one package uses the dependency, or when it must match a catalog version (`@vitest/browser-playwright` matches `vitest`). Keep every other dependency in the one package that uses it.
- Reference internal packages as `"workspace:*"`.
- When a dependency runs an install script, allow it under `allowBuilds` in `pnpm-workspace.yaml`.

## TypeScript

- Use TypeScript 6. Do not upgrade to TypeScript 7: the NestJS build needs the compiler API that 7 does not have.
- Write code and config files in TypeScript. Keep formats that a tool needs, such as `cspell.config.yaml`.
- In apps, import with `#/`, never `../`.

## React

- Import hooks by name (`useState`), not as `React.useState`. Generated shadcn files are exempt.

## Naming

- Use kebab-case for files and folders, except names that a tool requires (`AGENTS.md`, `[...path]`, `(app)`). No tool checks folder names, so check them yourself.
- Do not use single-character names, in callbacks, loops, destructuring and generated code too. The exceptions are `_` for an unused parameter and `z` for zod.
- Give each internal package the `@roll-bound/` scope. The folder name must match the part after the scope.
- Name the type-check script `type-check`, not `typecheck`.
- Use **Rollbound** in text that a person reads, `roll-bound` in code and identifiers, and `roll_bound` where a hyphen is not permitted. Never write `Roll Bound` or `Roll bound`.
- Write US English. Add a real word that cspell does not know to `words` in `cspell.config.yaml`. Do not add a British spelling.

## API design

- Define every request and response shape, value list and error code that `apps/api` and `apps/web` share in `@roll-bound/contracts`. Do not write these types by hand in either app.

## Environment variables

- Declare each variable in the app's `env.ts` and `.env.example`, and read it from `env`, not from `process.env`.
- Do not give a variable a default. A missing or empty value must cause a failure.

## Testing

- Unit tests use Vitest and sit beside the code. Web end-to-end tests use Playwright.
- Run the tests of the package you changed: `pnpm --filter @roll-bound/<package> test`.

## Code quality

- Run `pnpm lint`, `pnpm format`, `pnpm spell` and `pnpm type-check` from the repository root.
- Do not add `lint` or `format` scripts to packages. Run them through Turbo root tasks (`//#lint`, `//#format`, …).
- Use oxlint and oxfmt. Do not add ESLint or Prettier packages, configs or editor settings. One exception: oxlint loads `eslint-plugin-better-tailwindcss` through `jsPlugins`.
