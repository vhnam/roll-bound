# Rollbound mobile app — View my cameras and lenses

Status: ready-for-agent

## Problem Statement

When I pack a bag, buy a lens or stand at a repair counter, I want to check what I own: which cameras I have, which lenses fit them, and a serial number or an aperture. The app only offers cameras and lenses as choices when I load a roll, so I have to wait until I am back at the web app.

## Solution

A read-only Gear screen in the app, with Cameras and Lenses. It lists my gear, finds an item by name or serial number, and opens its details.

It follows [Gears Management](spec-gears-management.md) and adds to the [mobile app](spec-mobile-app.md). This document only says what the app includes and where it differs.

## User Stories

### Lists

1. As a photographer, I want to open Gear from the bottom bar, so that I reach my cameras and lenses in one tap.
2. As a photographer, I want Cameras and Lenses in separate tabs with counts, so that I see one kind at a time.
3. As a photographer, I want my gear ordered by brand and model, so that I find an item by scrolling.
4. As a photographer, I want items I named shown by that name, with brand and model below, so that I recognize them.
5. As a photographer, I want to see each camera's format and its mount or built-in lens, so that I know what goes with it.
6. As a photographer, I want to see each lens's focal length, maximum aperture and mount, so that I know which lens to pack.
7. As a photographer, I want my favorites marked, so that I spot the gear I use most.
8. As a photographer, I want a loaded camera marked, so that I do not pick up a camera that already holds film.
9. As a photographer, I want gear I no longer own listed separately under “Previously owned”, so that it does not mix with what I can use.
10. As a photographer with two identical items, I want their serial numbers or short IDs shown, so that I can tell them apart.
11. As a photographer, I want to search by brand, model, my name for it or serial number, ignoring case and extra spaces, so that I find an item quickly.
12. As a photographer whose search matches nothing, I want to be told and to clear it in one tap, so that I do not think the list is empty.
13. As a photographer, I want to refresh the lists, so that changes made on the web appear.
14. As a new photographer with no cameras or no lenses, I want to be told to add them on the web, so that I know where to start.

### Details

15. As a photographer, I want to open a camera and read what is recorded about it, so that I know exactly which body it is.
16. As a photographer with a built-in-lens camera, I want to see the lens's name, focal length, maximum aperture, serial number and aperture markings, so that I know its optics.
17. As a photographer with an interchangeable camera, I want to see its mount, so that I know which lenses fit.
18. As a photographer, I want to see a camera's shutter speeds, including B and T, so that I can plan an exposure.
19. As a photographer, I want to open a lens and read its focal length, apertures, aperture markings and mount, so that I can plan a shot.
20. As a photographer, I want to see serial numbers, so that I can quote them for insurance or repair.
21. As a photographer, I want to see purchase date, price, condition and notes, so that I remember what I paid and what is wrong with the item.
22. As a photographer, I want details that were not recorded left out, so that the recorded ones are quick to read.
23. As a photographer looking at gear I no longer own, I want its details to say so, so that I do not expect to use it.
24. As a photographer, I want to be told to edit gear on the web, so that I know where to go.

### General

25. As a photographer with no connection, I want a clear message and a retry, so that I do not think my gear is gone.
26. As a photographer whose session has ended, I want to be asked to sign in again.
27. As a photographer, I want these screens in my language, so that they match the rest of the app.
28. As a photographer using a screen reader or large text, I want every screen to work, and no mark to rely on color alone.

## Implementation Decisions

- A fourth destination in the bottom bar, “Gear”, after Stocks. A new gear feature holds the lists, the details screens and their view state.
- **No API, contract or database change.** The lists are `GET /api/gear/cameras` and `GET /api/gear/lenses`, which the app already reads when loading a roll. Both return every item with all its fields, including `loaded` and `mountName`, so details need no further request and the app does not read mounts.
- The camera and lens reads move to a gear repository that the film roll forms and the gear feature share.
- The app's camera and lens models and their JSON mappings gain the fields shown, copied from the shared contract. The rules for loading a roll do not change.
- Gear is read when first opened, and again on refresh.
- Ownership is shown as two groups in one list, owned first, instead of the web's tabs. There are **no filters and no sort menu**.
- Display and formatting follow the web's details screens: focal length and aperture labels, mount name or “Unknown mount”, built-in lens summary, and shutter speeds as written on a dial. Dates and prices use the app's formatting.
- Notes are shown as written, not rendered from Markdown, as roll notes are.
- Screens use the app's design system; new labels are added in both languages.

## Testing Decisions

- A good test drives the app as a person does and asserts on what is shown and on what was sent to the server, not on widget structure or wording.
- **One seam, the existing one: the HTTP client.** Widget tests run the whole app with the fake server.
- Cover: both tabs with their counts; previously owned gear kept apart from owned; search by name and serial number, with no match and Clear; opening a fixed-lens camera, an interchangeable camera and a lens; a failed read, with Retry, that does not look like an empty inventory; an ended session.
- Loading a roll keeps passing its tests after the reads move.
- Prior art: the app's widget tests for the Stocks tabs, search and details.

## Out of Scope

- Adding, editing and deleting cameras and lenses.
- Marking as no longer owned, restoring and marking favorites.
- Mount details and management.
- Opening gear from a roll, or the loaded roll from a camera.
- Photos, filters, sort and paging.
- Offline use.

## Further Notes

These are assumptions that have not been confirmed:

- “Display” means read-only.
- A bottom bar destination is the right entry, rather than a link from Account. It makes four destinations.
- Search is worth having on a personal inventory that is usually small.
