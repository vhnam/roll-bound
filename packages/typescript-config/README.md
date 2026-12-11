# `@roll-bound/typescript-config`

Shared `tsconfig` presets for the workspace.

| Preset               | For                                       | Used by                                                       |
| -------------------- | ----------------------------------------- | ------------------------------------------------------------- |
| `base.json`          | Any package: strict, ES2022, NodeNext     | The other presets, `packages/contracts`, root `tsconfig.json` |
| `nextjs.json`        | Next.js apps: Bundler resolution, no emit | `apps/web`, `apps/landing`, `apps/storybook`                  |
| `react-library.json` | React packages: `react-jsx`               | `packages/ui`                                                 |

`apps/api` has its own `tsconfig.json`, set up for NestJS (decorators, `nodenext`).

## Usage

Add the package as a dev dependency:

```json
"@roll-bound/typescript-config": "workspace:*"
```

Then extend a preset in the package's `tsconfig.json`:

```json
{
  "extends": "@roll-bound/typescript-config/nextjs.json"
}
```
