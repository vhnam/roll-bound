# AGENTS.md

The root `AGENTS.md` rules apply here too.

## Tech stack

- zod
- SWC for JavaScript, `tsc` for types
- Vitest

## Rules

- Keep Drizzle tables, Nest code and UI text out of this package: it holds only what the api and the web app send each other.
- Write relative imports without a file extension. swc adds `.js` when it builds `dist/`, which the api runs.
