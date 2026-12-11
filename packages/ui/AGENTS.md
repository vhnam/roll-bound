# AGENTS.md

The root `AGENTS.md` rules apply here too.

## Tech stack

- React and shadcn/ui on Base UI
- Tailwind CSS
- Tabler icons, Tiptap (rich text) and React Day Picker (dates)

## Rules

- `src/components/` holds only the components that `shadcn add` generates. Do not write your own there.
- `src/composed/` holds the shared components that we write, built from shadcn or Base UI parts.
- Generated shadcn files follow the naming rules. After `shadcn add`, rename their single-character values.
