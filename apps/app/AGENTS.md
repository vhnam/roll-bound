# apps/app

Flutter mobile app for iOS and Android. The root `AGENTS.md` applies, except its TypeScript rules.

- It is not a pnpm or Turborepo package. Run Flutter in this folder: `flutter run`, `flutter analyze`, `flutter test`.
- Dart cannot import `@roll-bound/contracts`. When you write a Dart model for an API request or response, copy the shape from `packages/contracts/src/`.
- `docs/rules/design.md` and the layouts of `packages/ui` are for the web. Do not assume they apply here.
- `lib/shared/theme/theme.dart` copies the web's colors, radius and fonts from `packages/ui`. Change both together, and take colors from the theme, not from literals.

## Structure

`lib/` follows the web app: dependencies point from `app/` to `features/` to `shared/`, never back, and features do not import each other. Import with `package:rollbound/…`, never `../`.

| Folder                | What it holds                                   |
| --------------------- | ----------------------------------------------- |
| `app/`                | The root widget: theme, language, which screen  |
| `features/<feature>/` | One feature's screens and logic                 |
| `shared/`             | What several features use: session, theme, l10n |
