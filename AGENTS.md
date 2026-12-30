# AGENTS.md

Rollbound tracks analog film photography. This repository is a pnpm and Turborepo monorepo, all in TypeScript except the Flutter app.

- `apps/web` - Next.js web app
- `apps/landing` - Next.js landing page
- `apps/app` - Flutter mobile app for iOS and Android
- `apps/api` - NestJS API on PostgreSQL
- `apps/storybook` - Storybook for the UI components
- `packages/contracts` - API contract shared by the web app and the API
- `packages/ui` - shared UI components

These rules apply to all of them. Read only what the task needs:

| Read                                                     | When                        |
| -------------------------------------------------------- | --------------------------- |
| `docs/rules/assistant.md`                                | Before any work             |
| `docs/rules/coding-standard.md`                          | Before you write code       |
| `docs/rules/design.md`                                   | Before you change UI        |
| The `AGENTS.md` of the app or package                    | Before you work in it       |
| `README.md`                                              | Setup                       |
| `docs/architecture.md`                                   | Boundaries or key decisions |
| `docs/specs/`, with their decisions in `docs/decisions/` | Their features              |

## General guidelines

- Use the simplest implementation that meets the confirmed requirements.
- Keep requirements apart from your assumptions and recommendations.
- Challenge unnecessary complexity, but do not change a confirmed requirement without saying so.
- Do not add speculative abstractions or behavior that nobody asked for.
- Preserve required behavior and architectural boundaries.
- Check your change against the original intent, not only the spec.

## Documentation

- Document durable knowledge, not the development process.
- Create a plan, brief or review document only when the user asks or the task needs it.
- Update an existing document instead of creating one, and do not repeat what another document says.

## Git

- Do not skip hooks with `--no-verify` unless the user tells you to.
- Do not run `lefthook run pre-commit --all-files`. It stages every file that it changes.
- Write commit messages to [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/#specification). Do not add a `Co-Authored-By` trailer or any agent attribution.

## Agent skills

### Issue tracker

Issues are local markdown files in `.scratch/<feature>/issues/`. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default triage roles, plus `blocked` and `done`. See `docs/agents/triage-labels.md`.

### Domain docs

Single context, with decisions in `docs/decisions/`. See `docs/agents/domain.md`.

## graphify

`graphify-out/` holds a knowledge graph of this project.

- When the user types `/graphify`, use the graphify skill before you do anything else.
- To explore how code relates (dependencies, flows, impact of a change), start with `graphify query "<question>"`, `graphify path "<A>" "<B>"` or `graphify explain "<concept>"`. Read a file that you already know, or search for an exact name, directly.
- Confirm what matters in the source code. The graph is derived and can be stale.
- After you change code, run `graphify update .`.
- A large diff to `graphify-out/graph.json` is expected. Do not flag it, and do not skip the update because of it.
