# apps/app

Flutter mobile app for iOS and Android. The root `AGENTS.md` applies, except its TypeScript rules.

- It is not a pnpm or Turborepo package. Run Flutter in this folder: `flutter run`, `flutter analyze`, `flutter test`.
- `integration_test/` runs on a device against a local API and creates a throwaway account: `flutter test integration_test --dart-define-from-file=env.json`. It removes the app from the device afterwards.
- Dart cannot import `@roll-bound/contracts`. When you write a Dart model for an API request or response, copy the shape from `packages/contracts/src/`.
- `docs/rules/design.md` and the layouts of `packages/ui` are for the web. Do not assume they apply here.
- `lib/ui/core/design/` is the design system: sizes in `tokens.dart`, the web's colors in `theme.dart` (change both together), and the components. Screens take text styles, spacing and colors from it, not literals. Every input, textarea, select and number field has a placeholder. Add a new component to `lib/gallery.dart` (`flutter run -t lib/gallery.dart`).

## Structure

`lib/` is layered (MVVM): `ui/` depends on `data/` and `domain/`, `data/` on `domain/`, and `domain/` on nothing. Import with `package:rollbound/…`, never `../`.

| Folder                   | What it holds                                           |
| ------------------------ | ------------------------------------------------------- |
| `domain/models/`         | Plain models and their rules: no JSON, HTTP or widgets  |
| `data/services/`         | Wrappers of the API and of plugins                      |
| `data/repositories/`     | Reads and writes that return domain models              |
| `data/models/`           | JSON to domain models, and domain inputs to JSON        |
| `ui/features/<feature>/` | `views/` and, when a view has state, `view_models/`     |
| `ui/core/`, `ui/app/`    | Theme, l10n, formatting; the root widget and its wiring |
| `config/`                | Build settings                                          |

A view gets its data and commands from a view model or its constructor, never from a repository. Only `ui/app/` creates services and repositories. Features do not import each other. Add a use case only when logic is too much for a view model or two of them need it.
