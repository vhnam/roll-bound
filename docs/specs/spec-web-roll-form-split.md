# Web roll form split: separate Add and Edit, as gear does

**Status:** ready-for-agent

## Problem Statement

The Add rolls screen and the Edit roll screen are one form, driven by one hook. An optional "existing roll" decides which screen it is. The form checks it about 30 times, and the 947-line roll form hook checks it about 37 times more. The heading, the delete button, the cancel link, the disabled rules, the status label, the stock and format choices, the schema, the default values, the draft key, the stock-dependent defaults, the save request and the "unconfirmed" state all branch on it.

So every rule that only applies to adding rolls (batch quantity and IDs, a lost creation response, recovery of a partial batch, starting a new batch) and every rule that only applies to editing a roll (version conflict, status correction, an archived stock, the open loading) runs through the same branches. A change to one screen has to be read against the other. This is how a roll form bug gets in that only shows up on the other screen.

Cameras and lenses do not have this problem. Each has one form that lays out the fields and takes a controller, an Add hook and an Edit hook that each return that controller, and two thin screens. The camera form has no Add/Edit checks at all.

Two smaller composition problems sit in the same app:

- Five places read a context with `useContext`. The app is on React 19, where `use()` is the current API, and the code already renders contexts with `<Context value>`.
- The catalog list content (labs, film stocks, scanners) takes three booleans that together describe one state: the Archived tab is empty, the list is empty, or it has rows. A caller can pass two of them as true at once.

## Solution

The Add rolls screen and the Edit roll screen look and behave exactly as today. In the code, each one has its own hook with only the rules that apply to it. Both pass a controller to one shared roll form that lays out the fields, the same shape as the camera and lens forms. A developer who changes how rolls are added does not have to read the edit rules, and the reverse.

Context reads use `use()`. The catalog list content takes one state value instead of three booleans.

## User Stories

1. As a photographer, I want the Add rolls screen to look and behave exactly as before, so that the change costs me nothing.
2. As a photographer, I want the Edit roll screen to look and behave exactly as before, so that the change costs me nothing.
3. As a photographer, I want to add a batch of rolls of one stock with a quantity from 1 to 100, so that I can record a box at once.
4. As a photographer, I want a lost creation response to be confirmed without creating duplicate rolls, so that my inventory stays correct.
5. As a photographer, I want explicit recovery when only some rolls of a batch can be found, so that I know what was saved.
6. As a photographer, I want to start a new batch only after confirming that the earlier request may still complete, so that I do not create duplicates by accident.
7. As a photographer, I want the process, format and shooting ISO to default from the film stock I pick when I add rolls, so that I type less.
8. As a photographer, I want my own ISO to stay once I edit it, so that a stock change does not overwrite it.
9. As a photographer, I want adding rolls to start from a film stock's page with that stock chosen, so that I do not pick it twice.
10. As a photographer, I want my roll draft kept when I leave to create a missing camera, film stock, lab or scanner, and restored when I come back, so that I do not lose my input.
11. As a photographer, I want the Edit roll screen to keep the roll's stock and format even when the stock is archived, so that old rolls stay correct.
12. As a photographer, I want a version conflict on Edit roll to show what changed and let me decide, so that I do not overwrite someone else's save.
13. As a photographer, I want to correct a roll's status on Edit roll, so that I can fix a past mistake.
14. As a photographer, I want the camera of a roll with an open loading to stay fixed on Edit roll, so that the loading history stays true.
15. As a photographer, I want to delete a roll from Edit roll, so that I can remove a mistake.
16. As a photographer, I want the scan and lab fields on both screens to work as before, so that development and scan history stay correct.
17. As a photographer, I want the lab, film stock and scanner lists to show the same empty, archived-empty, no-match and results states as before, so that nothing changes for me.
18. As a developer, I want an Add roll hook that holds only the rules for adding rolls, so that I can change adding without reading the edit rules.
19. As a developer, I want an Edit roll hook that holds only the rules for editing a roll, so that I can change editing without reading the add rules.
20. As a developer, I want one roll form that only lays out the fields and reads its controller, so that both screens share the layout without sharing mode checks.
21. As a developer, I want the roll form to follow the same shape as the camera and lens forms, so that every form in the app reads the same way.
22. As a developer, I want the rules both screens share (the stock list, scan and lab drafts, the stock-dependent format choices, the field sections for a status) in one place both hooks use, so that they cannot drift apart.
23. As a developer, I want the slots the app layer passes into the roll form (scans and lab field) to keep working, so that the feature boundary between film rolls, labs and scanners stays.
24. As a developer, I want context reads to use `use()`, so that the code follows the React 19 API.
25. As a developer, I want the catalog list content to take one state value, so that two contradictory states cannot be passed at once.
26. As a developer, I want the existing Playwright suite to pass unchanged, so that I know behavior did not change.

## Implementation Decisions

- **Follow the gear forms.** The camera and lens forms are the model: one form component that takes a heading, a submit label, an optional cancel target and a controller, and an Add hook and an Edit hook that each return that controller. The roll form takes the same shape.
- **Add roll hook.** It owns what only adding needs: the blank default values with today's received date and an optional film stock, the batch quantity and the batch IDs, the create request, the lost-response confirmation and the recovery of a partial batch, "start a new batch", and the stock-dependent defaults for process and shooting ISO.
- **Edit roll hook.** It owns what only editing needs: the default values from the roll, the archived stock lookup, the version-checked save through the shared edit-save hook, the conflict state and merge, the status correction label, the fixed camera of an open loading, and the delete action.
- **Camera draft recovery.** Keep the [MVP Release](spec-mvp-release.md) 08 return flow when splitting Add and Edit. Cancelling preserves the complete draft. Selecting a different camera clears only camera-dependent choices. Preserve localized validation and recovery in both languages.
- **Shared pieces stay shared.** The stock list, the field sections for a status, the format choices for a stock, the scan and lab draft save and restore, and the slots the app layer passes in (scans and lab field) are used by both hooks. Pull them out only as far as both hooks need. Do not add a generic form abstraction.
- **The schema follows the mode.** Each hook builds the schema it needs. The rules that differ today, such as quantity on add and the loading rules on edit, move to the hook that uses them.
- **The roll form has no mode checks.** It reads labels, disabled rules and optional pieces (delete button, conflict notice, batch recovery) from its controller or from what the screen passes in. It does not test whether a roll exists.
- **Thin screens stay thin.** The Add rolls screen calls the Add hook and renders the form. The Edit roll screen keeps its loading, not-found and error states, then calls the Edit hook with the loaded roll and renders the form. Their props from the app layer do not change.
- **The stock-dependent effect moves with the Add hook.** On Edit roll it only keeps the format valid for the chosen stock. Keep it as an effect for now: restoring a saved draft depends on it. Moving it to an event handler is out of scope.
- **`use()` for contexts.** The five context reads (lab scanners, lab workspace, film stock workspace, scanner workspace, field notes) use `use()`. Nothing else changes.
- **One state for catalog list content.** The catalog list content takes one value: archived tab empty, list empty, no match, or rows. Its three callers pass that value. The titles and descriptions it shows do not change.
- **No behavior, API or contract change.** No schema, API route, query key or proxy change.

## Testing Decisions

- A good test checks what a photographer or administrator can see and do, never how a component or hook is built inside.
- **Seam:** the existing Playwright suite, unchanged. No new seam and no new test. This is a refactor that keeps behavior.
- **What covers the roll form:** the film roll specs cover adding and finding rolls, a lost creation response, partial batch recovery, loading and unloading, adding from a stock, creating a missing stock with the draft kept, returning from camera creation on save and cancel in both languages, field validation, scan and lab defaults with a scanner added and the draft restored, and a past roll whose status is then corrected. The lens-choice spec covers the Load Roll form, which this work does not change.
- **What covers the cleanups:** the lab, scanner and film stock specs cover the empty, archived-empty, no-match and results states and the workspace contexts.
- **Prior art:** the camera and lens add and edit flows in the gear e2e specs, which already exercise the target shape.
- Run the whole web e2e suite before and after, and compare. A spec that fails before the change is not part of this work.

## Out of Scope

- Lab, scanner and film stock forms. Their optional Edit-only controller fields (conflict, discard, status change, archive dialog) work, and have 5 to 12 mode checks. Passing those parts in as composed pieces is a separate decision.
- Moving the stock-dependent defaults from an effect to event handlers.
- The Load Roll form and the one film roll list query (covered by the web bundle size spec).
- The `@roll-bound/ui` package and its components.
- New tests, including Vitest tests for logic pulled out of the roll form hook.

## Further Notes

- The render props on the lab and film stock Edit forms and the row render prop of the gear table are correct as they are: each gives the caller data it cannot get otherwise.
- Schedule the split after public beta launch. Start ticket 03 only after [Web Bundle Size](spec-web-bundle-size.md) 04 and [MVP Release](spec-mvp-release.md) 10. These changes share the roll form code. MVP 10 already depends on camera draft recovery (MVP 08). Ticket 04 follows 03.
