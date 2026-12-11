# AGENTS.md

The root `AGENTS.md` rules apply here too. `README.md` lists the presets and who uses them.

## Tech stack

- TypeScript `tsconfig` presets (JSON only, no code or build)

## Rules

- A change to a preset reaches every package that extends it, and `base.json` reaches all of them except `apps/api`. Run `pnpm type-check` from the repository root.
- Put an option that only one package needs in that package's `tsconfig.json`, not in a preset.
- When you add a preset or change who uses one, update the table in `README.md`.
