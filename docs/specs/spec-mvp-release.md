# Rollbound MVP — Track the first roll and find it again

Status: ready-for-human

## Problem Statement

I signed up to remember which film is in each camera and which lab has my rolls. Home gives me no starting point. If I try to load film before adding a camera, the camera picker gives me no way to add one. When I return with several identical rolls, their statuses alone cannot tell me which one to pick up from the lab.

## Solution

Make Home a working film logbook. Guide a new photographer through adding a camera, recording film and loading a roll. Supply common catalog stocks so photographers can start with the name on the box. Let returning photographers see what is loaded, what needs processing and what will expire soon. Keep each roll identifiable from Home through inventory and details.

Photographers can choose a shared mount when adding gear and use the entire web app in English or Vietnamese. Both [Mounts](../../docs/specs/spec-mounts.md) and [Language](../../docs/specs/spec-language.md) are required for the MVP. Their detailed requirements apply even where earlier planning notes defer delivery.

## User Stories

1. As a new photographer, I want to reach Home after signing up, so that I can start recording film immediately.
2. As a photographer following a saved link, I want to return to my destination after signing in, so that guidance never interrupts my task.
3. As a beginner, I want to see the steps for adding a camera, adding rolls and loading one, so that I understand how they relate.
4. As a photographer with film in storage, I want to add rolls before adding gear, so that I can start with what I have.
5. As a photographer recording past work, I want to skip setup, so that I can record a developed roll directly.
6. As a returning photographer, I want completed steps to reflect saved work, so that I can resume after an interruption.
7. As a film buyer, I want to search common catalog stocks by name, so that I can record a purchase without entering product specifications.
8. As a photographer, I want to choose a supported format and review the suggested shooting ISO, so that the roll reflects my film.
9. As a photographer using uncommon film, I want to add a personal stock and recover my draft, so that I can finish recording the roll.
10. As a photographer loading film, I want to add a missing camera from the picker, so that I can continue without finding the roll again.
11. As a photographer, I want to return from camera creation without losing my entries, so that cancelling is safe.
12. As a camera owner, I want to know why a camera is unavailable, so that I can choose a compatible, unloaded camera.
13. As a photographer, I want to confirm loading myself, so that creating gear cannot accidentally change a roll.
14. As a photographer, I want counts by active status, so that I can plan my next outing and lab visit.
15. As a photographer with several cameras, I want to see the film and shooting ISO in each loaded camera, so that I can choose one before leaving.
16. As a photographer with identical rolls, I want to see their short IDs, so that I can match each record to the physical roll.
17. As a photographer, I want to find exposed rolls, so that I know which ones still need processing.
18. As a lab customer, I want to see the development lab and time since submission, so that I can follow up on outstanding rolls.
19. As a lab customer, I want a roll with missing lab details to remain visible, so that incomplete records never hide outstanding work.
20. As a photographer, I want to see available film expiring soon, so that I can shoot it first.
21. As a photographer, I want to open the corresponding rolls from a count, so that I can act on what I see.
22. As a photographer, I want to see the recorded camera and development lab in inventory, so that I can trace a roll after development.
23. As a photographer, I want Home to reflect corrections and completed processing, so that I can trust the next visit.
24. As an administrator, I want to maintain the starter catalog through existing controls, so that corrections survive deployment.
25. As a photographer, I want my logbook to stay private, so that another account cannot see my gear or roll history.
26. As a photographer, I want to search the shared mount list or choose Unknown mount, so that I can save gear even when I cannot identify its mount.
27. As a photographer, I want to find lenses with the same mount as my camera, so that I can narrow my choices without assuming full compatibility.
28. As an administrator, I want to maintain mounts and see how many cameras and lenses use each one, so that I can correct names without breaking gear records.
29. As a new photographer, I want the app to follow my browser language, so that I can sign up and record my first roll in a familiar language.
30. As a signed-in person, I want to choose English or Tiếng Việt once, so that my choice follows me across devices.
31. As an administrator, I want both workspaces to use my chosen language, so that I can switch workspaces without changing languages.
32. As a photographer, I want password reset instructions in my language, so that I can recover access to my logbook.

## Implementation Decisions

### Home and first use

- Replace the User Workspace Home placeholder. Preserve the existing sign-in destination rules, workspace switcher and Admin Workspace. Use the signed-in account's camera and roll queries, including for administrators.
- Show optional guidance for Add camera, Add rolls and Load roll. Derive completion from an owned camera, any saved roll and a saved loading record respectively. A closed loading counts. Hide guidance once a loading exists. Allow dismissal for the current visit. No step blocks another action.
- Keep Add camera and Add rolls available after setup. Load roll opens a single available roll directly or the Available list when several exist. With none available, offer Add rolls. Never choose a camera or submit a loading on the user's behalf.
- Keep loading, failed and empty queries distinct. Offer retry on failure. Never interpret failed reads as an empty account.

### Finding rolls

- Count individual In stock, Loaded, Exposed, Sent to lab and Developed rolls, with Developed labelled “Completed”. Scanning a roll again adds nothing to a count. Link each count to its matching inventory tab with no unrelated filters. In stock maps to Available. Discarded remains accessible in inventory.
- List Loaded and Sent to lab rolls separately. Link each roll by title and short ID to its details. Show the recorded camera title and known shooting ISO for Loaded rolls. Show the current development lab name and elapsed calendar days since submission for Sent to lab rolls. Same-day submission is zero days. Omit elapsed time for missing or future dates.
- Keep rolls with unknown details visible. Indicate missing information without guessing. A scan's lab never substitutes for the development lab. Adding a scan alone does not remove a roll from Sent to lab.
- Group In stock rolls classified as Expires soon by stock and format. Show the count and earliest applicable expiry per group. Link to the matching available rolls with the expiry filter applied. Reuse inventory's three-month rule. Never infer a missing month.
- In By roll inventory, restore the recorded Camera column and show the development lab when known. Distinguish Self-developed from an unknown lab. Keep historical camera titles after unloading or renaming. Preserve By stock grouping, search, filters, sorting and navigation state.
- Show statistics from the same rolls. See [Home Statistics](spec-home-statistics.md).
- Home and inventory use the existing shared film roll list query. Home can ship independently of the cleanup of other readers in [Web Bundle Size](spec-web-bundle-size.md) 04. Reuse existing query refresh and confirmed action behavior. Do not maintain separate dashboard totals.

### Adding a missing camera

- Offer Add camera when choosing a camera for a new loading, both on an existing roll and in a roll draft. Keep the standard standalone camera creation destination unchanged.
- Reuse the draft return behavior used for personal stocks. Restore the originating roll or draft on return. Cancel and returns with the same camera preserve all unsaved values. Return only to a validated destination in the app.
- **Draft isolation (MVP 08).** Bind each draft to the signed-in account and its originating form. Apply this to camera, personal stock, lab and scanner creation, including existing draft flows. Restore only a matching draft. Ignore drafts with no verifiable owner. Another account using the same tab must never see, submit or overwrite the first account's entries.
- Complete [Web Bundle Size](spec-web-bundle-size.md) 03 before MVP 07. When the selected camera changes, including automatic selection after creation, clear only the lens, camera back confirmation and “Show lenses with other mounts” where present. Preserve unrelated fields. Restoring a draft alone must never trigger a reset.
- Refresh camera choices on return. Preselect the newly saved camera only if eligible. Otherwise explain the existing restriction and keep the choice open. Recheck format, ownership, open loading and any required camera back confirmation at submission. Preserve saved loading history.

### Starter catalog

Changed 2026-12-28: the catalog is no longer seeded. A new environment starts with no mounts or film stocks, and administrators add them. The seeding requirements below no longer apply.

- Check existing catalog coverage before deployment. Target 30–50 common catalog stocks across Kodak, Ilford, Fujifilm, CineStill, Fomapan and Kentmere. Include Kodak Portra 400, Kodak Gold 200 and Ilford HP5 Plus as searchable examples.
- Verify each product against manufacturer information before inclusion. Keep brand, manufacturer, film type, supported formats, Box ISO and process recommendations distinct. Preserve the existing shooting ISO rules. Exposure capacity belongs to the roll and can vary by packaging or camera.
- Use a versioned database seed with stable identities. Review existing catalog entries for overlap before inserting missing products. Preserve administrator edits and archived entries on repeat deployment. Never match or modify personal stocks. Do not introduce general duplicate merging or an external sync service.
- Use the existing catalog administration and roll creation contracts. No new dashboard API, onboarding account fields or lifecycle statuses are expected.

### Mounts

- Complete the existing Mounts specification before release. Preserve existing gear references. Only administrators can create, edit or delete mounts. Show aggregate usage without identifying owners. Refuse deletion while any camera or lens uses a mount.
- Use the same searchable list on camera and lens forms, including camera creation during loading. Allow Unknown mount and keep mount selection independent of film format. If a selected mount disappears, preserve the draft and refresh the choices.
- Match only identical, known mount records. Explain the limits of same-mount matching. Renames update current gear while recorded rolls retain their original mount names.

### Language

- Offer English and Tiếng Việt on Account. Apply the choice immediately and store it on the account. Other open devices pick it up on their next page load.
- Until a person chooses, use Vietnamese when the browser prefers Vietnamese and English otherwise. Signed-out screens remember the last language used in that browser.
- Localize all web screens, including authentication, both workspaces, Home, onboarding and Mounts. Cover validation, errors, dates and numbers. Preserve catalog data and user-entered text.
- Send password reset email in the account's chosen language. When no choice exists, use the requesting browser's language.

## Testing Decisions

Test externally observable behavior and persisted results. Avoid assertions about layout, exact copy, component structure or request counts.

- **Playwright for photographer workflows.** Extend existing authentication, workspace, film roll, personal stock draft and camera loading scenarios. Start with a new account, select a catalog stock, add a camera during loading, confirm and reload. Verify the same roll and camera through Home, inventory and details.
- Exercise skipped setup, a direct sign-in destination, cancellation with draft recovery, an incompatible camera and an already loaded camera. Compare cancellation with automatic selection of a different eligible camera. Verify that only the latter clears camera-dependent choices. Verify no unintended loading or duplicate roll after retry.
- Use two identical rolls with distinct short IDs. Follow count and group links to verify membership. Unload one, send it to a lab, record a scan from another lab, then mark it developed. Verify the correct roll leaves each active group at the right time. Correct its status and check again.
- Cover missing lab and submission date, renamed cameras, a fixed expiry boundary, expired stock and year-only expiry. Check that failed reads recover without creating data. Verify that results belong to the signed-in account.
- In Playwright, leave a draft as account A, switch to B in the same browser tab and revisit the return destination. Verify B cannot recover A's entries and can save its own values independently. Cover camera, personal stock, lab and scanner creation. Verify normal same-account recovery for each flow.
- **API and database tests for catalog seeding.** Follow the seeded mounts and film stock catalog integration tests. Apply migrations to an isolated database. Verify representative products, supported formats and ISO defaults through the authenticated API. Repeat deployment after editing and archiving entries. Verify stable IDs, unchanged administrator choices, no duplicate seed rows and an untouched same-name personal stock.

- **Mounts.** Extend the existing Playwright gear and lens selection scenarios. Verify same-mount matching, Unknown mount, draft recovery after deletion and historical names after renaming. Use existing API tests to check permissions and refusal to delete a mount that another account started using.
- **Language.** Run the first-roll journey in both languages. Use separate browser contexts to verify device defaults, immediate switching, persistence across devices and signed-out behavior. Check both workspaces, localized validation, dates and numbers, and unchanged catalog and personal data. Verify reset email language for both saved preferences and browser fallback.

### Release checks (MVP 14)

Before inviting beta users, run the following checks on the same release candidate. Record the commit, command and result for each check in the release ticket. Run end-to-end tests against an isolated test database. Resolve failures and rerun the checks before marking the release verified. A skipped check remains open.

- `pnpm lint`
- `pnpm type-check`
- `pnpm build`
- `pnpm --filter @roll-bound/api test`
- `pnpm --filter @roll-bound/web test`
- `pnpm --filter @roll-bound/contracts test`
- `pnpm test:e2e`

## Out of Scope

- Native mobile apps, a full responsive redesign, per-frame logging, image hosting and social features.
- Lab Receipts and User Management remain deferred until after the MVP. Existing account settings and administrator access to Mounts stay in scope.
- Spending reports beyond Home's film purchase totals by source, subscriptions and languages beyond English and Vietnamese.
- CSV export, new quick actions, analytics infrastructure and automated reminders. Reconsider these with beta evidence.
- Changes to the one-loading rule, scan history, camera eligibility or workspace permissions.

## Further Notes

The first release targets photographers managing several cameras or rolls. The proposed catalog size and two-minute first-roll goal are planning assumptions. Measure time to the first saved roll separately from time to the first loading.

Run Mounts verification (MVP 13) alongside Language 01–06. MVP 14 verifies release readiness. Schedule the bundle check and size reduction (Web Bundle Size 01–02) and [Web Roll Form Split](spec-web-roll-form-split.md) after public beta launch.

Before inviting beta users, verify the full desktop journey in English and Vietnamese. Test production email delivery, password recovery and backup restoration in an isolated environment. Publish privacy and support information and provide a feedback channel.

For a proposed beta of 20–30 photographers, observe first use without coaching. Record how many save a roll, load one and return to record their next roll within 60 days. Report counts alongside percentages. Use feedback to prioritize follow-up work.
