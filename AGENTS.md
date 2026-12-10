# AGENTS.md

Read `README.md` for the repository layout, setup, commands and git hooks. Each app has an `AGENTS.md` with rules for that app: `apps/web/AGENTS.md`, `apps/landing/AGENTS.md`, `apps/api/AGENTS.md` and `apps/storybook/AGENTS.md`. Read it before you work in that app. The rules below apply to all of the repository.

## Packages and scripts

- Give each new internal package the `@roll-bound/` scope. The folder name must match the part after the scope.
- Run lint and format only from the repository root, through Turbo root tasks (`//#lint`, `//#format`, …). Do not add `lint` or `format` scripts to packages.
- Name the type-check script `type-check` in every package. Do not use `typecheck`.
- Use kebab-case for file and folder names (`sign-in-form.tsx`, `alert-dialog.stories.tsx`).
- oxlint's `unicorn/filename-case` rule checks file names. No tool checks folder names, so check them yourself.
- Keep a name that a tool requires: `README.md`, `AGENTS.md`, `SKILL.md`, Next.js `[...path]` and `(app)`.

## API contract

- Put every request and response shape, value list and error code that `apps/api` and `apps/web` share in `@roll-bound/contracts` (zod schemas, with types inferred from them). Do not write these types by hand in either app.
- Keep Drizzle tables, Nest code and UI text out of the package. Write relative imports without a file extension, as in the api; swc adds `.js` when it builds `dist/`, which the api runs.

## Tooling

- Use pnpm only. Do not use npm, npx or yarn. For a one-off CLI, use `pnpm dlx`. Do not commit a lockfile from a different package manager.
- Use oxlint and oxfmt. Do not use ESLint or Prettier.
- Write US English (en-US). `pnpm spell` runs cspell with `cspell.config.yaml`. Add a real word that cspell does not know (a brand, a tool) to `words` there. Do not add a British spelling.
- The config files are `.oxlintrc.json` and `.oxfmtrc.json` at the root. `apps/api/.oxlintrc.json` contains the api's rules.
- Do not add ESLint or Prettier packages, configs or editor settings. One exception: oxlint loads `eslint-plugin-better-tailwindcss` through `jsPlugins` to fix legacy Tailwind classes.
- Use TypeScript 6, one version for all of the repository. Do not upgrade to TypeScript 7. The NestJS build uses the JavaScript compiler API of TypeScript, and TypeScript 7 does not have that API.
- Write all code in TypeScript, config files too (for example `postcss.config.ts`). One exception: the cspell config is `cspell.config.yaml`.

## Environment variables

- Declare each variable in the app's `env.ts` (`@t3-oss/env-core`) and in its `.env.example`. Read the variable from `env`, not from `process.env`.
- Do not give a variable a default. A missing or empty value must cause a failure.

## Dependencies

- Use exact versions only. Do not use `^` or `~`.
- When more than one package uses a dependency, put its version in `catalog:` in `pnpm-workspace.yaml`. Each package then lists it as `"catalog:"`.
- Also put a dependency in `catalog:` when it must match a catalog version exactly. Examples: `@vitest/browser-playwright` matches `vitest`, and `@tailwindcss/vite` matches `tailwindcss`.
- Keep every other dependency in the one package that uses it.
- Reference internal packages as `"workspace:*"`.
- When a dependency runs an install script, allow it under `allowBuilds` in `pnpm-workspace.yaml`.

## Git hooks

- Do not skip hooks with `--no-verify` unless the user tells you to.
- Do not run `lefthook run pre-commit --all-files`. It stages every file that it changes.

## Git commits

- Do not add a `Co-Authored-By` trailer or any other Claude attribution to commit messages. Write only the subject and the body.
- Write each commit message to the [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/#specification) specification.

## Naming

- Use **Rollbound** in all text that a person reads: UI text, page titles, emails and documentation prose.
- Use `roll-bound` in code and identifiers: the package scope `@roll-bound/`, and repository and folder names. Use `roll_bound` where a hyphen is not permitted (Postgres names).
- Never write `Roll Bound` or `Roll bound`.
- Do not use single-character names. This includes callback parameters, loop indices and destructured values. Name the value that the variable holds: `roll`, `stock`, `index`, `event`, not `r`, `s`, `i`, `e`.
- `pnpm lint` enforces this rule with oxlint's `eslint/id-length`, in `.oxlintrc.json` and in `apps/api/.oxlintrc.json`. You can use `_` for an unused parameter and `z` for the zod import.
- Generated shadcn files in `@roll-bound/ui` follow this rule too. Rename their values after `shadcn add`.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:

- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
