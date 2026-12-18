# Web bundle size: each page ships only the screens it renders

**Status:** ready-for-agent

## Problem Statement

The [architecture](../architecture.md#architectural-boundaries) requires server code to stay out of browser bundles. The web app warns about some imports from `#/server/**` in features and shared code. New folders outside those layers escape the rule. Next.js rejects client imports of modules marked with `server-only`, but an unmarked module can reach the browser even when it lives under `src/server/`. Neither app currently checks the production output for server modules.

A page in the web app downloads code for screens it never shows. Route pages import feature components through each feature's public entry (its `index.ts`). When a server page imports that entry, every client component the entry exports becomes part of the route's JavaScript, used or not.

Measured on the build of 2026-12-18: the camera detail page only renders the camera details and the camera's film history. It still ships the Add Film Roll form, the Edit Film Roll form, the Film Roll details screen and the Film Roll list. That one extra chunk is 83 KB (29 KB gzipped). 42 route files import a feature entry in this way, so most pages pay the same kind of cost.

The project already knows this cost across workspaces: a feature splits its code into `admin.ts` and `user.ts` entries so that one workspace does not ship the other's screens. The same cost still applies inside one workspace.

Two smaller problems sit in the same area:

- The Load Roll form clears the lens, the back-format confirmation and "show other mounts" in an effect that runs whenever the chosen camera changes, and once on mount. The reset is a reaction to the photographer's choice, not to rendering.
- The film roll list query is declared three times with the same key and fetch. Only one declaration should exist, so the key and the request cannot drift apart.

## Solution

Schedule tickets 03 and 04 independently of bundle measurement. Finish 03 before [MVP Release](spec-mvp-release.md) 07. Prefer 04 before MVP 03, which can already use the shared query. Run 01 and 02 after public beta launch.

Each page in the User Workspace and the Admin Workspace ships the client components it renders, plus what they import, and nothing else from other screens of the same feature. A photographer or administrator sees the same screens and behavior as today. Pages download less JavaScript, so they become interactive sooner.

A check runs after the production build and fails when a route ships a client component it does not render. This stops the problem from coming back as features grow.

Both Next.js apps reject unauthorized server imports at lint time and verify that no server module ships to the browser. This requirement applies independently of the schedule for the web app's size improvements.

The Load Roll form clears its camera-dependent fields when the photographer picks a camera, not in an effect. All film roll list reads use the one shared query.

## User Stories

1. As a photographer, I want the camera detail page to download only the camera details and the camera's film history, so that it opens faster.
2. As a photographer, I want the lens detail page to download only what it shows, so that it opens faster.
3. As a photographer, I want the film roll list to download only the list, not the Add and Edit roll forms, so that the list opens faster.
4. As a photographer, I want the film roll detail page to download only the details, development and scan screens it shows, so that it opens faster.
5. As a photographer, I want the Add and Edit screens for rolls, cameras, lenses, film stocks, labs and scanners to download only their own form, so that they open faster.
6. As a photographer, I want the film stock, lab and scanner list and detail pages to ship only their own screens, so that they open faster.
7. As a photographer, I want the account page to ship only the account screens, so that it opens faster.
8. As a visitor, I want the sign-in, sign-up, forgot-password and reset-password pages to ship only their own form, so that I can sign in sooner.
9. As an administrator, I want each Admin Workspace page (film stocks, labs, mounts, scanners, account) to ship only its own screens, so that admin pages open faster.
10. As a photographer, I want every screen to look and behave exactly as before, so that the change costs me nothing.
11. As a photographer, I want the rich text editor and viewer to keep loading in their own chunks, so that the earlier gain stays.
12. As a photographer loading a roll into a camera, I want the lens, back-format confirmation and "show other mounts" to clear when I pick a different camera, so that I never load a lens that does not fit the new camera.
13. As a photographer loading a roll, I want the form to keep my chosen lens when I only toggle "show other mounts", so that my choice is not lost.
14. As a photographer loading a roll, I want the form to start empty when it opens, as it does today, so that nothing unexpected is filled in.
15. As a photographer, I want the camera's film history, the Load Roll form and the film roll list to show the same rolls, so that the screens never disagree.
16. As a photographer, I want a roll I add, load, unload or delete to show up at once on every screen that lists rolls, so that I can trust the lists.
17. As a developer, I want a check after the production build that names the route and the extra client component when a route ships a screen it does not render, so that I can fix it before it merges.
18. As a developer, I want that check to pass on the current routes once this work is done, so that it starts as a clean baseline.
19. As a developer, I want the README's rules for feature entries to say how route pages import feature components, so that new features follow the same rule.
20. As a developer, I want the `admin.ts` and `user.ts` split between workspaces to keep working, so that one workspace never ships the other's screens.
21. As a developer, I want the existing Playwright suite to pass unchanged, so that I know behavior did not change.
22. As a developer, I want one declaration of the film roll list query, so that a change to its key or fetch reaches every reader.
23. As a developer, I want new folders in either app to inherit the server import rules without a configuration change.
24. As a developer, I want a server page to load private data and render a Client Component without giving that component access to server modules.
25. As a developer, I want a failure to identify the server module and how it reached the browser, even through a shared helper or lazy import.

## Implementation Decisions

### Server imports and browser bundles

- **Default deny.** Define the rule once in the root Oxlint configuration. Each app declares its server modules and allowed importers. Apply the rule as an error across both app roots, including new directories, `pages/**` and files outside `src/**`. Layer overrides must preserve it. An empty allowlist grants no access.
- **Web.** Protect all of `src/server/**`. Allow internal server imports, server pages, layouts, route handlers and the session lookup in `src/i18n/request.ts`. Limit Next.js configuration, Playwright configuration and the E2E files that need environment validation to the environment module. Keep validation usable outside React. Mark server runtime modules with `import 'server-only'` and reject missing markers except on modules explicitly shared with tooling, such as `src/server/env.ts`. Those exceptions still cannot enter browser code.
- **Landing.** Allow the server-rendered illustration component to read files with `node:fs`. Preserve public environment values used by the browser. Do not inherit the web app's exceptions.
- **Client boundary.** Both apps use App Router. Fetch server data in a Server Component and pass only browser-safe props to a separate Client Component. An allowed filename or directory never grants access to a `'use client'` module or its runtime dependencies. No `getServerSideProps` exception is needed.
- **Import resolution.** Check the resolved target of runtime imports, re-exports, `require()` and dynamic `import()`. Cover aliases and relative paths, including `#/server/**`, `./server/**`, `../server/**` and `src/server/**` wherever they resolve to protected code. Check every possible target of a computed import. Reject it when the targets cannot be determined. Type-only imports emit no browser code.
- **Production verification.** Check each app's fresh production build for protected modules in all browser chunks, including shared and lazy chunks. Use module identities from the build to catch transitive imports and unmarked modules. Fail if the required build data is missing. Report the offending module and the importing route or chunk. Keep this check independent of the web-only unused component check.

### Web bundle size and form behavior

- **Try the smallest fix first.** Mark the web app's own modules as free of side effects in its package manifest, so the bundler can drop re-exports that a page does not use. Rebuild and run the new bundle check. If every route passes, the README rule "a module is closed" stays as it is and this is the whole bundle fix.
- **Fallback if the bundler still includes unused exports.** Route files under the app router import each client component from its own module path inside the feature, not from the feature's `index.ts`. Feature code keeps importing other features through their public entry. The README Structure rules change to say so: route pages import components by path, and everything else imports through the entry. This changes a documented rule, so the README update is part of the work, not a follow-up.
- **Unused component check.** A script in the web app runs after `next build`. For each app route it reads the route's client reference manifest and the JavaScript chunks the route loads. It fails when a chunk of the route contains a client component that the route's server tree does not render. To decide what a route renders, follow the route's server imports (page, layouts and the client components they import directly), not the feature entries they pass through. The failure output names the route and the extra component. It runs as a separate package script that needs a fresh build, and it is not part of `turbo build`. Wiring it into CI is out of scope.
- **What counts as allowed for size.** Code the route's own client components import, and code split into lazy chunks (such as the rich text editor and viewer), is allowed. Code that loads only from another route's components is not.
- **Load Roll form reset.** The camera select calls a single camera-change handler that clears the lens, the back-format confirmation and "show other mounts". Run it only for a different camera. Remove the effect that watches the camera ID. MVP 07 reuses the handler when it preselects a newly created camera. Restoring the same camera must keep the draft intact. The form's initial values stay as they are today, so nothing has to run on mount. The "kept lens" rule for "show other mounts" does not change.
- **One film roll list query.** The film roll list query already declared with the film roll hooks is the only declaration. The camera's film history and the Load Roll form read it, and stop declaring their own. The key stays `['film-rolls']`, so the existing invalidations keep working.
- **No behavior, API or contract change.** No schema, API route or proxy change. The API proxy's allowed paths do not change.

## Testing Decisions

### Server boundary acceptance tests

Use small fixtures with harmless marker values. Run the checks against both app configurations.

| Case                                                                                                              | Expected result                                                                                                                  |
| ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| A feature, shared helper, new top-level folder or `pages/` file imports a protected module                        | Lint exits with an error for each unauthorized importer, including under existing overrides.                                     |
| The same target is imported by alias, relative path, re-export, literal `require()` or dynamic import             | Each form fails lint. An unresolved computed target also fails lint.                                                             |
| A server page reads session data and renders a Client Component with safe props                                   | Lint and production build pass. Moving the server import into the Client Component fails.                                        |
| A Client Component reaches a marked server module through a helper outside `src/`                                 | Next.js rejects the production build.                                                                                            |
| A fixture bypasses lint and ships an unmarked protected module in an initial, shared or lazy chunk                | The production output check fails for each chunk type and identifies the module. The same module used only on the server passes. |
| Next.js startup, Playwright, server-side translation and landing illustration rendering use their allowed imports | All pass. Reusing an exception from the other app fails.                                                                         |

### Web bundle size and form behavior

- A good test checks what a photographer or administrator can see and do, or what a route ships, never how a component is built inside.
- **Behavior:** the existing Playwright suite is the seam. It must pass unchanged. The lens-choice spec covers loading a roll into a camera and keeping a chosen lens. Add one case there: pick a camera, choose a lens, pick a different camera, and verify that the lens, back-format confirmation and “show other mounts” all reset.
- **Bundle size:** use the post-build unused component check. Prove it works by showing it fails on the build before the fix (the camera detail page ships the film roll forms) and passes after.
- **Query:** no new test. The e2e flows that add, load and delete rolls and then read the camera's film history already cover it.
- **Prior art:** Playwright specs under the web app's `e2e/` folder (gear, film rolls, labs, scanners) and their shared action helpers. Vitest unit tests sit next to pure `lib/` modules. Nothing in this work is a pure `lib/` change, so it adds no Vitest test.

## Out of Scope

- Server prefetch of query data with TanStack's `HydrationBoundary`, so pages render with data instead of skeletons. The review found this to be the larger loading cost, but it changes the web app's role in the architecture document and needs its own decision.
- Moving the stock-dependent effect in the film roll form (process, format and ISO defaults) to event handlers. Restoring a saved roll draft depends on it, and it causes no known bug.
- Bundle size of the shared layout and the `@roll-bound/ui` package.
- Running the post-build checks in CI.
- Landing page size optimization, Storybook and the API.

## Further Notes

- The measurement used the `.next` build made at 20:34 on 2026-12-18, a few minutes before the last commit (20:39, the rich text chunking). Rebuild before you take a baseline.
- Next.js memoizes the same `fetch` within one request, so the session lookup that the layout and each admin page both make reaches the API once. It needs no change.
- `@roll-bound/ui` is imported by component path, and Next.js already optimizes `@tabler/icons-react` imports by default. Neither is part of the problem.
