# AGENTS.md

The root `AGENTS.md` rules apply here too.

## Tech stack

- Next.js (App Router) and React
- TanStack Query, TanStack Table, React Hook Form and zod
- axios for browser requests, Better Auth client for sign-in
- Tailwind CSS and `@roll-bound/ui`
- Vitest and Playwright

## Layout

Follow the Structure section in `README.md`. The code is feature-driven:

| Folder                    | Holds            |
| ------------------------- | ---------------- |
| `src/app/`                | Thin routes      |
| `src/features/<feature>/` | Business code    |
| `src/server/`             | Server-only code |
| `src/shared/`             | Common code      |

## Access control

Every `page.tsx` under `src/app/admin/` calls `await requireAdmin()`. The layout's call is not enough: a layout does not run again on navigation.

## Translation

All text a person reads goes through `next-intl`, with messages in `src/i18n/messages/` (`en.json` and `vi.json`, same keys). Read the Language section of `README.md` first: translator naming, error codes instead of server messages, zod message keys, and `@roll-bound/ui` built-in text.

## Forms

Bind each form value through an `<X>Field` in `src/shared/components/form/`, which wraps a controlled input in React Hook Form. Add a new field component there instead of using `register` or `Controller` in a form.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
