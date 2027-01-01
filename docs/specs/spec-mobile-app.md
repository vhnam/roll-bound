# Rollbound mobile app — Keep the logbook current away from the desk

Status: ready-for-agent

## Problem Statement

I load, unload and drop off film while I am out, but my logbook is a desktop web app. By the time I get home I have forgotten which camera holds which film, when I finished a roll or which lab has it. Standing at a shelf, I cannot check what film I already own.

## Solution

A pocket companion for iOS and Android. It shows what is loaded, what is at a lab and what expires soon, finds any roll, records each step of a roll's life at the moment it happens, and adds newly bought film. Setting up the account and gear, and bookkeeping, stay on the web.

The app follows [Film Rolls](spec-film-rolls.md), [Language](spec-language.md) and the Home rules of the [MVP release](spec-mvp-release.md). This document only says what the app includes and where it differs. Viewing film stocks is added by [View film stocks](spec-mobile-film-stocks.md). Viewing cameras and lenses is added by [View my cameras and lenses](spec-mobile-gear.md). Offline use and offline writes, out of scope here, are added by [Use the logbook with no connection](spec-mobile-offline.md).

## User Stories

### Sign-in and account

1. As a photographer, I want to sign in with my email and password or with Google, so that I see my own logbook on my phone.
2. As a returning photographer, I want to stay signed in after closing the app, so that I can record a roll quickly.
3. As a photographer, I want wrong credentials explained without saying whether the email exists, so that my account is not revealed.
4. As a new visitor, I want to be told that accounts are created on the web, so that I know where to start.
5. As a photographer who forgot my password, I want to be told to reset it on the web, so that I can get back in.
6. As a photographer, I want to sign out, so that someone else using my phone cannot see my logbook.
7. As a photographer whose session has ended, I want to be asked to sign in again, so that I do not mistake it for an empty logbook.
8. As a photographer who archived my account, I want to be told that signing in restored it, so that I am not surprised.
9. As a photographer, I want the app in the language of my account, so that it matches the web.
10. As a photographer who has not chosen a language, I want the app to follow my phone, so that I can read it from the start.
11. As a photographer, I want to change the language in the app, so that I do not need the web for it.

### Home

12. As a photographer, I want to see each loaded camera with its film and shooting ISO, so that I can choose one before leaving.
13. As a lab customer, I want to see the rolls at a lab with the lab's name and the days since submission, so that I can follow up.
14. As a photographer, I want to see film expiring soon, so that I shoot it first.
15. As a photographer, I want counts by status that open the matching rolls, so that I can act on them.
16. As a new photographer with no camera, I want to be told to add one on the web, so that I understand why I cannot load a roll.
17. As a photographer, I want to refresh Home, so that changes made on the web appear.

### Rolls

18. As a photographer, I want my rolls grouped by status, so that I find the ones I can act on.
19. As a photographer, I want to search by short ID, film stock, camera or lab, so that I find the physical roll in my hand.
20. As a photographer with identical rolls, I want to see their short IDs, so that I can tell them apart.
21. As a photographer, I want to open a roll and read what is recorded about it, so that I know its history.
22. As a photographer, I want details that were not recorded left out, so that nothing is guessed for me and the recorded ones are quick to read.

### Actions

23. As a photographer, I want to be offered only the actions that a roll's status allows, so that I cannot record an impossible step.
24. As a photographer, I want to load a roll by choosing a camera, with today's date filled in, so that recording it takes a few taps.
25. As a photographer, I want to see why a camera cannot take a roll, so that I can choose another.
26. As a photographer, I want to set the shooting ISO when loading, so that the record matches how I shoot.
27. As a photographer, I want to unload a roll with the date, frames and notes, so that I remember what happened.
28. As a photographer, I want to send a roll to a lab with the date, process and push/pull, so that the lab visit is recorded at the counter.
29. As a photographer, I want to mark a roll developed, by a lab or by myself, so that it leaves the outstanding list.
30. As a photographer, I want to discard a damaged roll with a reason, so that it leaves my active film.
31. As a photographer, I want to return a discarded roll to stock, so that I can undo a mistake.
    - As a photographer, I want to add a scan to a roll that is at a lab or developed, including a second scan, so that each digitizing is on record.
32. As a photographer, I want my entries kept when a save fails, so that a weak signal does not lose them.
33. As a photographer, I want a retried save not to record a step twice, so that my history stays correct.
34. As a photographer who also edited the roll on the web, I want to be told that it changed and see the current version, so that I do not overwrite it.

### Adding film

35. As a film buyer, I want to search for a film stock by name, so that I can record what is in my hand.
36. As a film buyer, I want to add several identical rolls at once, so that a pack of rolls takes one entry.
37. As a film buyer, I want to enter the expiry year and month printed on the box, so that the app can warn me.
38. As a film buyer, I want to record price and source when I want to, so that web statistics stay complete.
39. As a photographer whose stock is not listed, I want to be told to add it on the web, so that I am not stuck without knowing why.

### General

40. As a photographer with no connection, I want a clear message and a retry, so that I do not think my data is gone.
41. As a photographer using a screen reader or large text, I want every screen to work, so that I can use the app.

## Implementation Decisions

### Scope

- The app lives in the existing Flutter app folder, for iOS and Android, phone portrait first.
- Screens: Sign in, Home, Rolls, Roll detail, one form per action, Add rolls, Profile, Manage account, Settings. The bottom bar holds Home and Film rolls; a menu button before the name in the app header opens a drawer from the left with the account, its roll, exposure and camera counts, Gear, Film stocks, Settings and the website's Help. Settings holds the theme (System, Light or Dark, kept on the phone), the language, the website's terms of service and privacy policy, and Sign out. The account at the top of the drawer and of Settings opens Profile: Gear, Film stocks, Manage account, Settings, the website's Help and the version, still to be decided. Manage account changes or creates the password, archives the account and deletes it, by the rules of [Account Management](spec-account-management.md). The sign-in screen then says which happened.
- The actions are Load, Unload, Send to lab, Mark developed, Add scan, Discard and Return to stock. **Change lenses is not offered.**
- Add scan follows [Scanners](spec-scanners.md). The scanner and lab are chosen from existing records. Scans are not edited or removed in the app.
- On a developed roll, Discard is a quiet button at the end of the details.
- Loading into an interchangeable camera offers optional lenses, with the choices of the web. Change lenses is not offered. Cameras, lenses, film stocks and labs are chosen from existing records and never created or edited.
- As on the web, loading into a camera that depends on its film back, or has another format, needs a confirmation of the back.
- Home has no statistics and no first-use steps.
- A roll's recorded camera is not labelled “Previously owned”, because that needs a separate cameras request.
- Add rolls creates rolls In stock only. It asks for stock, format, quantity, exposure capacity and expiry, with price and source optional.
- The Rolls screen has status tabs and search. It has no other filters, sorting or By stock view.
- An expiring-film group on Home opens its own list of those rolls, since the Rolls screen has no expiry filter.

### Server access

- **The app calls the API directly**, not the web app's proxy, so it works when only the API is deployed. No API code, contract or database change is needed.
- The API's own address is a trusted origin in its settings. The app sends it as the origin of every write.
- The app keeps the session cookie in the platform's secure storage, sends it on each request and deletes it on sign-out. It never logs it.
- The server address is a build setting. Release builds use HTTPS only.

### Data

- Dart models copy the shapes of the shared contract, only the fields the app uses. Responses are tolerated when they gain fields.
- The status-to-action table, the camera rules and the expiry rules are copied from the web and contract. The server stays authoritative and its refusals are shown.
- The app chooses the IDs of new rolls and loading records and reuses them on retry, as the contract requires.
- Each action sends the version of the roll that was read. On a version conflict the app reloads the roll and keeps the entries.
- A discard of a loaded roll sends the phone's local date as the unloaded date.
- Home and Rolls come from the one film roll list. Data is fetched from the server; the copy on the phone and offline writes are in [Use the logbook with no connection](spec-mobile-offline.md). Failed, loading and empty stay distinct.

### Appearance

- The app looks like the same product as the web: its colors (light and dark, following the phone), fonts and logo come from the shared UI package's theme, and its corners are square and borders thin, as the shared components are. Sizes and touch targets are those of a phone. They are copied, so a theme change on the web must be copied too.
- Layout and navigation are those of a phone, built from Material components. Screens group their content in cards as the web does, in one column; its other layout rules do not apply. Status and expiry are never shown by color alone.

### Google sign-in

- The app gets an ID token from Google on the phone and sends it to the API's social sign-in route. No API change is expected.
- The app requests the token for the web's Google client ID, a build setting, so that the server accepts it. Android needs its own OAuth client with the signing key's fingerprint, and iOS its own client.
- A cancelled Google sign-in shows no error.
- The App Store generally requires a privacy-preserving option, such as Sign in with Apple, beside Google sign-in. Decide this before publishing.

## Testing Decisions

- A good test drives the app as a person does and asserts on what is shown and on what was sent to the server. It does not assert on widget structure.
- **One seam: the HTTP client.** Widget tests run the whole app with a fake server and in-memory session storage in place of the real ones. No new seam is added to the web or the API.
- Cover: sign-in, refused sign-in and ended session; Home with loaded, at-lab and expiring rolls; each action from its status; a disabled camera with its reason; a failed save retried with the same IDs; a version conflict; adding several rolls; both languages; a failed read that does not look like an empty account.
- Cover the copied expiry and camera rules through the same tests, at a fixed date.
- Prior art: the app's existing widget test, and the web app's end-to-end film roll scenarios for which behaviors matter.
- Before release, run sign-in, one action and sign-out by hand against a running web app on an iOS and an Android device. The fake server cannot prove the origin and cookie behavior.

## Out of Scope

- Sign-up and password reset.
- The Admin Workspace.
- Creating or editing cameras, lenses, mounts, film stocks, labs and scanners.
- Editing or removing scans, changing lenses, lab receipts and statistics.
- Edit roll, corrections, recording a past roll and deleting a roll.
- Offline use, notifications, barcode or short ID scanning, widgets, tablet layouts and choosing the theme in the app.
- Publishing to the app stores and mentioning the app on the landing page.

## Further Notes

These are assumptions that have not been confirmed:

- The app is a companion: a photographer already has an account and a camera from the web. Sign-up stays on the web.
- Online only is enough for the first version.
- Google ID token sign-in has not been tried. Try it before building on it.
- Sign-in and sign-out against the API have not been tried on a device or a deployed server.
