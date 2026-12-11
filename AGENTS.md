# AGENTS.md

Rollbound tracks analog film photography. This repository is a pnpm and Turborepo monorepo, all in TypeScript.

- `apps/web` - Next.js web app
- `apps/landing` - Next.js landing page
- `apps/api` - NestJS API on PostgreSQL
- `apps/storybook` - Storybook for the UI components
- `packages/contracts` - API contract shared by the web app and the API
- `packages/ui` - shared UI components

These rules apply to all of them. Read `docs/rules/assistant.md` before you work, and `docs/rules/design.md` before you change UI. Before you work in an app or package, read its `AGENTS.md` if it has one. Read `README.md` for setup, `docs/architecture.md` when the task touches boundaries or key decisions, and `docs/specs/` when it touches their features, with their decisions in `docs/decisions/`. Do not load documentation that the task does not need.

## General guidelines

- Use the simplest implementation that meets the confirmed requirements.
- Keep requirements apart from your assumptions and recommendations.
- Challenge unnecessary complexity, but do not change a confirmed requirement without saying so.
- Do not add speculative abstractions or behavior that nobody asked for.
- Preserve required behavior and architectural boundaries.
- Check your change against the original intent, not only the spec.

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

## Documentation

- Document durable knowledge, not the development process.
- Create a plan, brief or review document only when the user asks or the task needs it.
- Update an existing document instead of creating one, and do not repeat what another document says.

## Git

- Do not skip hooks with `--no-verify` unless the user tells you to.
- Do not run `lefthook run pre-commit --all-files`. It stages every file that it changes.
- Write commit messages to [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/#specification). Do not add a `Co-Authored-By` trailer or any agent attribution.

## graphify

`graphify-out/` holds a knowledge graph of this project.

- When the user types `/graphify`, use the graphify skill before you do anything else.
- To explore how code relates (dependencies, flows, impact of a change), start with `graphify query "<question>"`, `graphify path "<A>" "<B>"` or `graphify explain "<concept>"`. Read a file that you already know, or search for an exact name, directly.
- Confirm what matters in the source code. The graph is derived and can be stale.
- After you change code, run `graphify update .`.
- A large diff to `graphify-out/graph.json` is expected. Do not flag it, and do not skip the update because of it.
