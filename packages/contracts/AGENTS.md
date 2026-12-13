# AGENTS.md

The root `AGENTS.md` rules apply here too.

## Tech stack

- zod
- SWC for JavaScript, `tsc` for types
- Vitest

## Rules

- Keep Drizzle tables, Nest code and UI text out of this package: it holds only what the api and the web app send each other.
- Import from a parent folder with `#/`, not `../`. You can use `./`.
- Do not write file extensions in imports. The swc build makes each `#/` import relative and adds `.js`. The api runs this output in `dist/`.
- The `.d.ts` files in `dist/` keep `#/`. The `imports` field in `package.json` resolves it.
