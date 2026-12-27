# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Active hobbyist film photographers with several cameras and rolls in flight, who lose track of which film is loaded where and which lab has which roll.

Secondary, inferred from the specs: beginners recording their first roll, and administrators who maintain the shared catalog (film stocks, mounts, labs, scanners).

## Product Purpose

A logbook for analog film photography. It records cameras, lenses and film stock, and follows each roll from storage into a camera, to the lab and to its scans.

Success (inferred): a photographer can say where any roll is and what to do with it next.

## Positioning

Know where every roll is.

## Operating Context

- Before shooting: check which cameras, lenses and film are available.
- Shooting: load a roll (Loaded), unload it (Exposed).
- After the last frame: see which lab has the roll, mark it Developed, note its scans and scanner.
- A physical roll is matched to its record by a short ID.
- Lab receipts record what was spent on lab services.

## Capabilities and Constraints

- The web app is designed for desktop. Phone and narrow-window layouts are deferred. The landing page reflows on phones.
- English and Vietnamese in the web app. The landing, privacy and support pages are English.
- Light and dark themes.
- Scans are noted, not uploaded: image files stay with the photographer.
- Records are private to their account.
- A mobile app is unreleased and lives outside this repository. Do not mention it in public copy.

## Brand Commitments

- Name: Rollbound.
- The landing page uses a vintage "contact sheet / darkroom log" look built from the shared design system.
- Copy is short and plain, and names the result of an action ("Add camera", "Track your first roll").

## Evidence on Hand

- unDraw illustrations in `apps/landing/public/illustrations/`.
- No testimonials, user numbers, press or pricing. Do not invent any.

## Product Principles

1. The roll's whereabouts come first. Gear inventory and spending support it.
2. Record what the photographer actually did. Nothing changes a roll without their confirmation.
3. Incomplete records stay visible. Missing details never hide outstanding work.
4. A missing item (film stock, camera) can be added without losing the current entry.
5. Claim only what works today.

## Accessibility & Inclusion

The landing page requires 4.5:1 text contrast in both themes, keyboard access with visible focus, a sensible screen reader order and reduced motion. Inferred: the same applies to the web app. Status is never shown by color alone.
