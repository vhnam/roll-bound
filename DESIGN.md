---
name: Rollbound
description: A darkroom logbook for film photographers.
colors:
  safelight-orange: 'oklch(0.553 0.195 38.402)'
  safelight-wash: 'oklch(0.98 0.016 73.684)'
  paper: 'oklch(1 0 0)'
  print-cream: 'oklch(0.987 0.022 95.277)'
  ink: 'oklch(0.147 0.004 49.3)'
  pencil: 'oklch(0.547 0.021 43.1)'
  tray-grey: 'oklch(0.96 0.002 17.2)'
  rule-line: 'oklch(0.922 0.005 34.3)'
  film-base: 'oklch(0.216 0.006 56.043)'
  reject-red: 'oklch(0.505 0.213 27.518)'
typography:
  display:
    fontFamily: 'Space Grotesk, sans-serif'
    fontSize: '3.75rem'
    fontWeight: 700
    lineHeight: 1
    letterSpacing: '-0.025em'
  headline:
    fontFamily: 'Space Grotesk, sans-serif'
    fontSize: '1.5rem'
    fontWeight: 400
  title:
    fontFamily: 'Space Grotesk, sans-serif'
    fontSize: '1.125rem'
    fontWeight: 400
  section:
    fontFamily: 'Space Grotesk, sans-serif'
    fontSize: '0.875rem'
    fontWeight: 500
  body:
    fontFamily: 'Geist Mono, monospace'
    fontSize: '0.75rem'
    fontWeight: 400
  label:
    fontFamily: 'Geist Mono, monospace'
    fontSize: '0.75rem'
    fontWeight: 500
rounded:
  none: '0'
spacing:
  xs: '4px'
  sm: '8px'
  md: '16px'
  lg: '24px'
  xl: '32px'
components:
  button-primary:
    backgroundColor: '{colors.safelight-orange}'
    textColor: '{colors.safelight-wash}'
    typography: '{typography.label}'
    rounded: '{rounded.none}'
    height: '32px'
    padding: '0 10px'
  button-outline:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.ink}'
    rounded: '{rounded.none}'
    height: '32px'
    padding: '0 10px'
  button-outline-hover:
    backgroundColor: '{colors.tray-grey}'
  input:
    textColor: '{colors.ink}'
    typography: '{typography.body}'
    rounded: '{rounded.none}'
    height: '32px'
    padding: '4px 10px'
  badge:
    backgroundColor: '{colors.safelight-orange}'
    textColor: '{colors.safelight-wash}'
    rounded: '{rounded.none}'
    height: '20px'
    padding: '2px 8px'
  card:
    backgroundColor: '{colors.paper}'
    textColor: '{colors.ink}'
    rounded: '{rounded.none}'
    padding: '16px'
---

# Design System: Rollbound

## Overview

**Creative North Star: "The Darkroom Logbook"**

A ruled, typed record kept beside the enlarger. Monospace entries, hairline rules and square corners make the app read as a log, and one safelight orange marks what you can act on and where a section begins. The intended character is warm and nostalgic.

Today the warmth comes from the orange, the faintly brown neutrals and the film details on the landing and sign-in pages: sprocket holes, frame numbers and a contact sheet. The signed-in app is still a plain white tool. Treat paper tones and film character inside the app as a direction to take on purpose, not as something already built.

This system is not gradient-heavy marketing and not rounded, soft SaaS.

**Key Characteristics:**

- Square corners everywhere.
- Small monospace body text with geometric sans headings.
- One accent, used sparingly.
- Flat surfaces divided by rules.
- Film details as decoration on public pages.

## Colors

One warm orange on near-white paper with brown-tinted greys. Theme tokens live in `packages/ui/src/styles/globals.css`, with a dark value for each.

### Primary

- **Safelight Orange** (`primary`): primary buttons, links, count badges on the selected tab, the grease-pencil mark, and the left edge of section headers and filter bars (with a 10% tint behind).
- **Safelight Wash** (`primary-foreground`): text on orange.

### Neutral

- **Paper** (`background`, `card`): app surfaces.
- **Print Cream** (Tailwind `amber-50`): the landing page background in the light theme only.
- **Ink** (`foreground`): text.
- **Pencil** (`muted-foreground`, `ring`): secondary text and focus rings.
- **Tray Grey** (`muted`, `accent`): hover fills and row stripes (`bg-muted/50`).
- **Rule Line** (`border`, `input`): every divider and field outline.
- **Film Base** (Tailwind `stone-900`): film strips and frames, dark in both themes.

### Status

- **Reject Red** (`destructive`): errors and destructive actions, as a 10% fill with red text.
- **Status** (`success`, `warning`, `info`): green, yellow and blue, filled and lettered like `destructive`. Orange stays for actions.

The `chart-1` to `chart-5` teal tokens come from the theme preset; no screen described here uses them.

### Named Rules

**The Safelight Rule.** Orange marks an action or the start of a section. It is never a large fill or a background wash beyond the 10% header tint.

**The Token Rule.** In the app, use theme tokens. Raw palette steps are only for film objects that must stay the same in both themes.

## Typography

**Display Font:** Space Grotesk (`font-heading`, applied to every `h1` to `h6`)
**Body Font:** Geist Mono (loaded as `--font-sans`)
**Mono Font:** JetBrains Mono (`font-mono`)

The monospace body is the logbook voice; Space Grotesk headings give it a printed label.

### Hierarchy

- **Display** (700, 2.25rem, 3.75rem from `sm`, tight tracking): landing hero only.
- **Headline** (400, 1.5rem): add and edit screen titles.
- **Title** (400, 1.125rem): list screen titles.
- **Section** (500, 0.875rem): form section and card headings.
- **Body** (400, 0.75rem): app text, tables, fields.
- **Label** (500, 0.75rem): buttons and badges.

### Named Rules

**The Small Type Rule.** The app runs at 0.75rem. Below that only decorative film edge print (10px).

## Layout

Desktop first. The app shell is a collapsible sidebar, a 48px sticky top bar with the sidebar trigger and breadcrumb, then a sticky page header with the title and actions. List screens pad 24px; form screens pad 32px with 24px between section cards. Fields stack with 20px gaps and pair in two or three columns.

A list is one frame: filter bar, then table or empty message. Heading and add action sit above it, then search and a results line.

The landing page centers on `max-w-3xl` for the hero and `max-w-5xl` for two-column jobs that alternate sides, separated by sprocket dividers, and collapses to one column below `md`. The sign-in pages split in two from `lg`.

## Elevation & Depth

Flat. Depth comes from rules, a 1px ring (`foreground` at 10%) around cards, and tints. Only floating layers cast a shadow (`shadow-md` on select and menu popups), plus a small one on the sidebar logo.

### Named Rules

**The Flat Page Rule.** Nothing resting on the page has a shadow.

## Shapes

Square. Buttons, inputs, badges, cards, popups and menu items use no radius. The exceptions are objects: the logo tile, the sprocket holes (1px) and the grease-pencil ellipse. The `--radius` scale exists in the theme but is not the house style.

## Components

Generated shadcn components on Base UI live in `packages/ui/src/components`, our own in `packages/ui/src/composed`, and app-level lists and forms in `apps/web/src/shared/components`.

### Buttons

Compact, square and typed.

- **Primary:** orange fill; hover 80% opacity; 32px (28px small, 36px large).
- **Outline:** rule-line border on paper; hover tray grey.
- **Secondary, Ghost, Link:** quiet fill, no fill, orange underline.
- **Destructive:** 10% red fill, red text.
- **States:** press moves down 1px; focus shows a border and 1px ring; disabled at 50% opacity. Width stays the same while busy.

### Inputs

Square, 1px border, transparent fill, 32px. Focus: pencil border and ring. Error: red border and ring, message below in red.

### Badges

Square, 20px. Status is always text; color is never the only cue.

### Cards and Section Headers

Square, ring instead of shadow, 16px spacing. A form section puts a header band flush at the top: 2px orange left edge, 10% orange tint, section type. Read-only detail cards use a `muted` band without the edge.

### Lists

A bordered frame whose filter bar carries the same orange edge and tint. Selected ownership tabs turn paper-white with a filled count badge. Rows stripe at `bg-muted/50`; hover and focus use `bg-primary/5`. Use `text-foreground/70` for quiet text on the tint.

### Navigation

Left sidebar with Tabler icons, collapsible to icons. The brand is the logo with "Rollbound" in tracked uppercase heading type.

### Film Details (signature)

Contact sheet and numbered frame on the landing page; a film strip with `ISO 400 · 36 EXP` on sign-in. All hidden from assistive technology. Illustrations are unDraw drawings recolored with the accent and warm greys.

## Do's and Don'ts

### Do:

- **Do** keep corners square.
- **Do** separate content with 1px rules and tints.
- **Do** use `border-l-2 border-l-primary bg-primary/10` for form section headers and filter bars.
- **Do** check every screen in light and dark.
- **Do** respect reduced motion.

### Don't:

- **Don't** use gradient text, glows or glass panels.
- **Don't** use pill buttons, large radii or floating shadowed cards.
- **Don't** write raw color values in the app.
- **Don't** signal status by color alone.
