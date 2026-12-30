# Design rules

For `apps/web` and `packages/ui`. Read this before you change how a screen looks or behaves.

## Components

Where a shared component goes is in `packages/ui/AGENTS.md`.

## Color

- Use theme tokens (`primary`, `muted`, `secondary`, `destructive`). Do not write raw color values.
- A light `primary` tint with a `primary` left edge marks a form section header, a list's filter bar or the Admin sidebar header: `border-l-2 border-l-primary bg-primary/10`.
- On that tint, use `text-foreground/70` for quiet text. `text-muted-foreground` is too faint there.
- People can choose Dark on the Account screen. Keep the `.dark` tokens and `dark:` utilities, so a screen works in both themes.

## Lists

- Order: heading with the add action, search, results line, then one frame.
- The frame header holds the ownership tabs with counts, then the filters and Sort. The table or empty message sits inside the frame.
- Column headings are for screen readers only, because the Sort menu changes the order. A list with no Sort menu, such as the mounts list, shows its headings.
- Stripe even rows with `bg-muted/50`. Hover and keyboard focus use `bg-primary/5`.
- Give a column a fixed width when its content changes in place.

## Status

- Show a short status as a badge with text. Color is never the only cue.
- Show a pending change inside the control or badge that it changes, with a spinner.

## Buttons

- Name the result: “Add camera”, “Save changes”.
- Use text. Add an icon only when it adds meaning, such as the plus on an add action. Use an icon alone only for a familiar control with an accessible name.
- Keep a button's width the same while it is busy.

## Platform

- Design for desktop. Phone and narrow-window layouts are deferred.
