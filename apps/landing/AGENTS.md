# AGENTS.md

The root `AGENTS.md` rules apply here too.

## Tech stack

- Next.js (App Router) and React
- Tailwind CSS and `@roll-bound/ui`

## Layout

A public landing page with privacy, terms and support pages, organized like `apps/web`. Import across folders with `#/`, which points at `src/`. Imports go one way: `app/` → `features/` → `shared/`.

| Folder                    | Holds                                |
| ------------------------- | ------------------------------------ |
| `src/app/`                | Thin routes                          |
| `src/features/<feature>/` | Page content, behind its `index.ts`  |
| `src/shared/`             | Code with no domain, such as env     |
| `public/illustrations/`   | unDraw SVG files, read at build time |

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
