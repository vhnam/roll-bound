# Rollbound mobile app — Use the logbook with no connection

Status: ready-for-agent

## Problem Statement

I load, unload and drop off film where the signal is weak or missing: outdoors, abroad, in a shop basement, at a lab counter. There the app shows only "no connection". I cannot check which film is in a camera, and I cannot record the step I am doing, so I have to remember it for later.

## Solution

The app keeps a copy of my logbook on the phone. With no connection I can read it and record the same steps as with one, including adding film. Each step recorded offline is a **pending change**: it shows in the logbook at once, is marked as not yet sent, and the app sends it when the server answers again. If the server refuses one or the app cannot tell whether it was recorded, the app keeps what I entered and tells me why.

This changes the offline behavior in [the mobile app spec](spec-mobile-app.md), [View my cameras and lenses](spec-mobile-gear.md) and [View film stocks](spec-mobile-film-stocks.md). Their other rules still apply.

## User Stories

### Reading

1. As a photographer with no connection, I want the app to open on my logbook, so that I can use it at once.
2. As a photographer, I want to see my loaded cameras, rolls at a lab and expiring film offline, so that I can decide what to shoot or follow up.
3. As a photographer, I want to search and open rolls offline, so that I can identify the roll in my hand.
4. As a photographer, I want my cameras, lenses and film stocks readable offline, so that I can check what I own at a shelf.
5. As a photographer, I want to know that I am seeing a saved copy and when it was read, so that I do not take it for the latest.
6. As a photographer who has never synced on this phone, I want to be told that a connection is needed, so that I do not mistake it for an empty logbook.
7. As a photographer, I want the copy updated without doing anything, so that it is recent when the signal drops.

### Recording

8. As a photographer, I want to load and unload a roll offline, so that the date and camera are recorded when it happens.
9. As a lab customer, I want to send a roll to a lab and mark it developed offline, so that I can record it at the counter.
10. As a photographer, I want to add a scan, discard a roll and return it to stock offline, so that no step waits for a signal.
11. As a film buyer, I want to add rolls offline, so that I can record film in the shop.
12. As a film buyer, I want to use a roll I added offline, such as loading it, so that I do not have to wait to shoot it.
13. As a photographer, I want to be told that a new roll gets its short ID when it is sent, so that I know why I cannot label it yet.
14. As a photographer, I want the logbook to reflect my pending changes (status, camera in use, counts), so that the next step offered is the right one.
15. As a photographer, I want the same camera and expiry rules offline, so that I cannot record an impossible step.
16. As a photographer, I want a saved-on-this-phone message after recording offline, so that I do not enter it twice.
17. As a photographer, I want pending changes to survive closing the app or restarting the phone, so that nothing is lost.

### Sending

18. As a photographer, I want pending changes sent by themselves when I open or return to the app with a connection, so that I do not have to remember.
19. As a photographer, I want to send them on demand, so that I can finish before going offline again.
20. As a photographer, I want to see which rolls have changes not yet sent, and how many there are, so that I know whether the web is up to date.
21. As a photographer, I want changes sent in the order I made them, so that the history is correct.
22. As a photographer whose connection drops while sending, I want no step recorded twice, so that my history stays correct.
23. As a photographer, I want to undo a pending change before its first send attempt, so that I can fix a mistake.

### Refusals and conflicts

24. As a photographer who also edited the roll on the web, I want my pending change held rather than applied over that edit, so that nothing is overwritten.
25. As a photographer, I want to see why a change was refused or could not be confirmed and what I had entered, so that I can check the current roll and record it again if needed.
26. As a photographer, I want to discard a refused change, so that the logbook shows the server's version.
27. As a photographer, I want changes to other rolls still sent when one is refused, so that one problem does not block everything.
28. As a photographer, I want later changes that depend on a refused one held too, so that they are not applied to the wrong state.
29. As a photographer, I want to be told on Home that a change needs my attention, so that I notice it.

### Account and privacy

30. As a photographer, I want to stay signed in offline, so that a weak signal does not lock me out.
31. As a photographer whose session ended, I want my pending changes kept and sent after I sign in to the same account, so that I do not lose them.
32. As a photographer signing out, archiving or deleting my account, I want to be warned that pending changes will be lost, so that I can send or resolve them first.
33. As a photographer, I want signing out, archiving or deleting the account to remove the copy from the phone, so that the next person cannot read it.
34. As a second account on the same phone, I want never to see or send another account's data.
35. As a photographer using either language or a screen reader, I want every offline state readable, not shown by color or icon alone.

### What still needs a connection

36. As a photographer, I want sign-in, account management and changing the language to say they need a connection, so that I know it is not broken.

## Implementation Decisions

### Scope

- Offline reads: Home, Rolls, Roll detail, Gear and Film stocks, and the choices of every form (cameras, lenses, stocks, labs, scanners).
- Offline writes: Load, Unload, Send to lab, Mark developed, Add scan, Discard, Return to stock and Add rolls.
- **No API, contract or database change.** Use the existing client-chosen IDs, roll versions and write responses. Some unanswered writes cannot be confirmed and need the photographer's attention.

### Copy on the phone

- One local store behind one small interface: it reads and writes the copy and the pending changes of one account. The real one is a JSON file in the app's private folder; tests use one in memory. It needs `path_provider`. No database: the logbook is small and is read whole.
- The secure storage keeps cookies and settings, as now, plus the signed-in user and their server account ID, so that the app can start offline. The store is scoped to that ID.
- The copy is the server's JSON as received, read by the existing models. Refresh unreadable or outdated copies from the server. If pending changes cannot be read, keep the file and show an error before replacing it.
- A full sync reads rolls, cameras, lenses, stocks, labs and scanners. Keep each collection and its last successful read time separately. Replace only collections that were read successfully. A collection never read is unavailable. Show when the data on a screen was last read and which form choices are missing. A form that needs a missing collection requires a connection.
- Serialize local store writes. Write the entire store to a temporary file and replace the previous file atomically. Save a change before acknowledging it to the photographer or attempting to send it. If saving fails, keep the form entries and show an error. Save a confirmed server response and remove its queue entry in the same store write. If that save fails, stop sending until the store can be written again.
- The file is excluded from Android and iOS backups.

### Pending changes

- A pending change holds the entries of one action or add, the IDs chosen for it, and the expected roll version for that step. Keep the original entries and IDs on every retry. Record that a send was attempted before making the request, so a restart can check its result.
- The logbook shown is the server copy with pending changes applied in order. It is derived, never saved over the copy. Derive camera occupancy and counts from those rolls too. Exclude refused, uncertain and held changes from this view, but keep their entries and reasons in the list of changes needing attention.
- Every roll write goes through the queue. Online, send it at once when possible. While offline, save it locally and wait for a successful server read before attempting a send. An immediate, definitive refusal stays in the open form as today, with its entries preserved. A refusal of a change already saved for later needs attention in the queue.
- Send changes one at a time, oldest first among those that can be sent. The expected version of each successive action is the version after its preceding action (new rolls start at version 1). Use the response to update the server copy. Each action advances the version by one. If a read or response shows an additional server change, hold the rest of that roll's chain. A refresh never changes the expected version of a queued action.
- A successful write response confirms the action. After an unanswered send, read the server copy before deciding what to do:
  - If the roll still has the expected version, retry with the same version and entries.
  - Confirm a load or scan when the roll has the expected next version and contains its client-chosen record ID and matching entries.
  - Confirm an add when all its chosen roll IDs exist with matching entries at version 1. Retry with the same IDs if all are absent.
  - Otherwise mark the change **uncertain** and hold its chain. Matching fields alone cannot confirm an action. Never retry an uncertain change automatically.
  - If the read fails, leave the change awaiting confirmation. Try the read again on the next sync.
- A send answered with an error that is neither a refusal nor a gateway error (such as a 500, an unreadable or codeless answer, or not found) leaves the change pending. It holds only its rolls' chains, is retried on later syncs and stays in the logbook as not sent. It is also listed as needing attention, where the photographer can discard it; explain that it may already have been recorded.
- A definite version conflict or refusal marks the change **refused**. Hold later changes on every affected roll, including all rolls of a refused add. For a timed-out request that later receives a refusal on retry, check the server copy again before classifying its outcome. The photographer can discard a refused or uncertain change after reviewing the current server version and its saved entries. Explain that an uncertain change may already have been recorded.
- Check attempted changes against fresh server data before applying them to the logbook again. Before deriving the logbook or sending changes, revalidate later changes in order against the available copy and preceding valid changes. This covers dependencies across rolls, such as unloading one roll before loading another in the same camera. Hold a change whose prerequisites no longer hold after an undo, refusal or conflict. A camera already in use on the server may also refuse a load. Continue with independent valid changes.
- Undo is offered only for changes that have never been attempted. It removes the selected change. Hold any later dependent changes for review, including actions on rolls from an undone add. When discarding a refused or uncertain change, hold its dependents in the same way. Show the affected changes before confirmation.
- A roll added offline has no short ID until sent; the app says so and never invents one.

### Connection and session

- No connectivity plugin. A request that gets no answer (or a gateway error) means offline.
- Sync runs on start, on resume, on pull to refresh, after recording, and from a Send now control. At most one sync runs at a time. Repeated triggers share it, and changes recorded during it are picked up before it finishes. It does not run in the background.
- A failed session check at start opens the saved logbook if there is a saved user with matching account data and restored session cookies. An explicit ended session locks the saved logbook until sign-in.
- After an ended session, pending changes stay on the phone and are sent only after the server confirms the same account ID. Signing in to another account asks before discarding them. Until the person agrees, keep the previous store locked and do not open or sync the new logbook.
- Stop sync before changing accounts or signing out. Ignore results from requests belonging to the previous session, including cookie changes. Never send a queued request with another account's cookies. Warn about all unresolved changes before sign-out, archive or delete and let the person cancel to send or resolve them. Clear the local copy, queue and saved user on sign-out or confirmed account closure. Sign-out works offline.

## Testing Decisions

- A good test drives the app as a person does and asserts on what is shown and what was sent. It does not assert on widget structure or on the file's contents.
- **Same seam as now:** whole-app widget tests with a fake HTTP client, plus the in-memory local store, as session storage already has. Offline is the fake server failing; a restart is pumping the app again over the same store.
- Cover: opening offline with and without a copy; partial sync failure and missing form choices; each action recorded offline, then sent; add rolls then load one, offline; order and versions of a chain; a lost answer not sent twice; a committed action with a lost answer followed by a web edit; a matching web edit after a lost answer; a version conflict holding later changes while other rolls send; two rolls sharing a camera after a refusal or undo; refused and held changes excluded from counts; undo before sending and unavailable after an attempt; restart with pending changes; overlapping sync triggers; ended session, same and other account; account switching during sync; warnings and removal on sign-out, archive and delete.
- Test the file store separately for interrupted writes. A failed write leaves the previous store readable, and a restart between sending and saving the answer leaves the change available for confirmation.
- Prior art: the app's widget test, including its failed-save retry and version conflict cases.
- Before release, run one airplane-mode round by hand on an iOS and an Android device. The fake cannot prove that the file survives a restart.

## Out of Scope

- Offline support in the web app.
- Offline sign-in, account management or language change.
- Creating or editing gear, stocks, labs or scanners.
- Background sync, notifications and syncing between phones without the server.
- Merging or overwriting on conflict.
- Encrypting the copy beyond the platform's app sandbox.

## Further Notes

- Confirmed: reading offline, recording actions and adding rolls offline, and the test seam.
- Undo is available before the first send attempt. Explicit sign-out and account closure warn before discarding changes. The copy uses the platform's app sandbox for privacy.
- A stock's details that are not in the list (an archived catalog stock) may still need a connection.
