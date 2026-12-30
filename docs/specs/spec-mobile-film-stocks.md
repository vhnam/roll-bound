# Rollbound mobile app — View film stocks

Status: ready-for-agent

## Problem Statement

At a shelf or a counter, I want to know about a film: its ISO, type, formats and the process it needs. The app only offers film stocks as a choice when I add rolls, so I have to wait until I am back at the web app.

## Solution

A read-only Stocks screen in the app. It lists the catalog and my own film stocks, finds one by name, and opens its details.

It follows “Discovering film stocks” in [Film Stocks](spec-film-stocks.md) and adds to the [mobile app](spec-mobile-app.md). This document only says what the app includes and where it differs.

## User Stories

### List

1. As a photographer, I want to open Stocks from the bottom bar, so that I reach film stocks in one tap.
2. As a photographer, I want the catalog and my own stocks in one list, so that I search in one place.
3. As a photographer, I want stocks grouped by brand and ordered by title, so that I find one by scrolling.
4. As a photographer, I want to see each stock's name, ISO, type and formats, so that I compare films without opening them.
5. As a photographer, I want my own stocks marked “Mine”, so that I can tell them from catalog stocks with the same name.
6. As a photographer, I want discontinued stocks marked, so that I know a film may be hard to buy.
7. As a photographer, I want tabs for All, Catalog, Mine and Archived with counts, so that I can narrow the list.
8. As a photographer, I want to see my archived stocks under Archived only, so that they do not crowd the others.
9. As a photographer, I want to search by brand, name or manufacturer, ignoring case and extra spaces, so that I find a film quickly.
10. As a photographer whose search matches nothing, I want to be told and to clear it in one tap, so that I do not think the list is empty.
11. As a photographer, I want to refresh the list, so that stocks added on the web appear.
12. As a new photographer, I want an empty list or tab to say why, so that I am not confused.

### Details

13. As a photographer, I want to open a stock and read every field recorded about it, so that I know what the film is.
14. As a photographer, I want an unknown type, ISO or process shown as “Not set”, so that nothing is guessed for me.
15. As a photographer, I want the recommended processes and shooting ISOs, so that I expose and develop correctly.
16. As a photographer, I want to see who made a film and which stock it was respooled from, so that I know what I am really shooting.
17. As a photographer, I want to open that original stock, so that I can read about it too.
18. As a photographer, I want to see whether a stock is public or mine, so that I know where to change it.
19. As a photographer, I want an archived stock to say that it was archived, so that I know why I cannot add rolls of it.
20. As a photographer reading a roll, I want to open its film stock, so that I can check its process before going to the lab.
21. As a photographer looking at an archived stock from a roll, I want its details to open, so that my history stays readable.
22. As a photographer, I want to be told to add or edit stocks on the web, so that I know where to go.

### General

23. As a photographer with no connection, I want a clear message and a retry, so that I do not think my stocks are gone.
24. As a photographer whose session has ended, I want to be asked to sign in again.
25. As a photographer, I want these screens in my language, so that they match the rest of the app.
26. As a photographer using a screen reader or large text, I want both screens to work, and no mark to rely on color alone.

## Implementation Decisions

- A third destination in the bottom bar, after Home and Film rolls. A new film stocks feature holds the list and details screens and their view state.
- **No API, contract or database change.** The list is `GET /api/film-stocks`, which the app already reads for Add rolls. It holds active public stocks and all the photographer's own, archived included. A stock that is not in it, such as an archived public stock on a roll, comes from `GET /api/film-stocks/{id}`.
- The app's film stock model and its JSON mapping gain the fields shown on the two screens, copied from the shared contract. Response fields the app does not use are ignored.
- Add rolls keeps its current behavior, including offering no archived stock.
- Features do not import each other: the root wiring connects a roll to its stock's details.
- Grouping, tabs, counts and search behave as on the web. The app has **no filters, sort menu or paging**: one scrolling list ordered by title.
- Display rules are the web's: process names only for one or two recommendations, otherwise each process with its ISO; the printed Box ISO label; Still or Cine only for stocks with motion-picture formats; unset fields left out except type, ISO and process.
- The description is shown as written, not rendered from Markdown, as roll notes are.
- The product website is shown as selectable text, not opened, so no dependency is added.
- Screens use the app's design system; new labels are added in both languages.

## Testing Decisions

- A good test drives the app as a person does and asserts on what is shown and on what was sent to the server, not on widget structure or wording.
- **One seam, the existing one: the HTTP client.** Widget tests run the whole app with the fake server.
- Cover: each tab's stocks and counts; search, with no match and Clear; an archived public stock absent from the list but opening from a roll; the original stock opening from details; a failed read, with Retry, that does not look like an empty list; an ended session.
- Prior art: the app's widget tests for the Rolls tabs, search and Roll detail.

## Out of Scope

- Adding, editing, archiving and restoring film stocks.
- Catalog management.
- Add rolls from a stock's details.
- Filters, sort, paging and product images.
- Opening the product website in a browser.
- Offline use.

## Further Notes

These are assumptions that have not been confirmed:

- “View” means read-only.
- A bottom bar destination is the right entry, rather than a link from Account or Add rolls.
- The web's filters are not needed on a phone for the first version.
