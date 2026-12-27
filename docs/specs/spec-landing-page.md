# Landing page

**Status:** built.

## Problem Statement

A film photographer who finds Rollbound cannot learn what it does: the landing app still shows the starter page. There is no explanation of the product and no way from it into the web app.

## Solution

One public page with a vintage "contact sheet / darkroom log" look built from the current design system. It is organized by the photographer's jobs, not by app features (get ready, shoot, after the last frame), and sends the visitor into the web app.

## User Stories

1. As a visitor, I want to see in the first screen what Rollbound is for, so that I can decide whether to read on.
2. As a film photographer, I want the page grouped by what I am doing (before, during and after shooting), so that I can find my own situation without learning the app's feature names.
3. As a film photographer, I want to see that I can know which cameras, lenses and film I have before I shoot, so that I can plan.
4. As a film photographer, I want to see that an uncommon film can be added as a personal stock, so that I know mine will fit.
5. As a film photographer, I want to see that I can know which roll is in which camera, so that I will not lose track of it.
6. As a film photographer, I want to see that I can know which lab has my film, so that I do not forget a roll.
7. As a film photographer, I want to see that I can find a roll's scans and the scanner used, so that I can trace an image back to its roll.
8. As a visitor, I want each job illustrated, so that the page is easy to scan.
9. As a visitor, I want a sign-up action in the first screen and at the end of the page, so that I can start whenever I am convinced.
10. As a returning user, I want a “Sign in” link in the header, so that I can get to the app quickly.
11. As a visitor, I want only features that work today, so that I am not misled after signing up.
12. As a visitor, I want the page to follow my device's light or dark preference and let me switch it, so that it is comfortable to read.
13. As a visitor on a phone, I want the page to reflow without sideways scrolling, so that I can read it from a shared link.
14. As a keyboard user, I want every link and button reachable with a visible focus, so that I can use the page without a mouse.
15. As a screen reader user, I want one top heading, ordered section headings, silent illustrations and decoration, so that the page makes sense read aloud.
16. As a visitor with low vision, I want text to meet 4.5:1 contrast in both themes, so that I can read it.
17. As a visitor who reduces motion, I want no animated movement, so that the page does not bother me.
18. As a visitor on a slow connection, I want the drawings to arrive with the page at a set size, so that it needs no extra image requests and does not jump.
19. As someone sharing the link, I want a title and description, so that the preview says what Rollbound is.
20. As the owner, I want the landing page to use the shared theme and components, so that it stays consistent with the app.
21. As the owner, I want the web app's address to be configuration, so that each environment links to the right place.

## Implementation Decisions

- Only the landing app changes. No API, database or contract change.
- `/privacy` and `/support` are static English pages linked from the footer, as the [MVP Release](spec-mvp-release.md) requires. Their contact address is a public environment variable.
- Sections, in order: header (name, theme toggle, Sign in, Sign up); hero (headline "Know where every roll is.", one line of explanation, Track your first roll, a contact sheet); three job groups; closing call to action (heading "Your next roll starts here.", button "Get started"); footer.
- The job groups, numbered as film frames:

  | Frame and headline        | The photographer's job                        | Features it covers                                   |
  | ------------------------- | --------------------------------------------- | ---------------------------------------------------- |
  | 01 · Get ready            | Know which cameras, lenses and film they have | Cameras, lenses, mounts, film stocks, rolls in stock |
  | 02 · Shoot                | Know which roll is in which camera            | Loading a roll, Loaded and Exposed                   |
  | 03 · After the last frame | Know where the film and its scans are         | Labs, sending a roll, Developed, scans, scanners     |

- Each group has a small label naming the job, a short headline, one or two sentences and one illustration. Feature names appear only in the sentences, never as headings or cards.
- Until the mobile app is built, each group's illustration is an unDraw drawing: “Moments Captured” (01), “Photographer” (02) and “Photo album” (03). There are no phone frames or app screens. Screenshots of the mobile app replace the drawings later. The page does not mention the mobile app, and there are no store links.
- The hero is centered: a one-line description of the product above a large headline, then one sentence, Track your first roll and the contact sheet.
- The groups are stacked sections that are all visible, not tabs or a carousel.
- Colors are theme tokens; `primary` is the safelight accent. A warm paper background, if used, is a Tailwind palette step scoped to the landing app, not an invented value and not a change to the shared theme.
- Fonts stay as they are: Space Grotesk headings, Geist Mono body. Film edge lettering uses the existing fonts.
- Vintage details are CSS or inline SVG: sprocket-hole dividers, film frames around the illustrations (numbered for the three job groups), ink-stamp status badges, faint grain in the hero only. Decoration is hidden from assistive technology. No VHS effects, light leaks or filters over screenshots.
- unDraw's license allows free commercial use without attribution. “Landscape photographer” goes below the closing call to action. The files are downloaded by hand, because the license forbids automated downloading, and committed to the landing app. Their accent color uses the `primary` token and their cool greys become warm palette steps, they are checked in both themes, and they are hidden from assistive technology.
- Film details, such as sprocket holes and stamps, stay as SVG drawn for this page.
- Shared UI components come from the UI package. Film-themed pieces stay in the landing app.
- The page is static and rendered on the server. No new dependency, no animation library.
- One new public environment variable holds the web app's origin, validated with the others and added to the example env file. An optional one holds the landing page's own origin, for the share image. “Sign up”, “Track your first roll” and “Get started” link to the web app's sign-up screen, and “Sign in” to its sign-in screen. The links read “Sign up” and “Sign in”, matching the web app and its URLs.
- The theme follows the device until the visitor uses the header toggle, which switches between light and dark and is remembered in that browser; switching back to the device's theme follows the device again. It uses the existing theme provider and its cross-fade, which is skipped under reduced motion. The toggle is an icon button with an accessible name that says what it will do, and it keeps its size before and after the page loads.
- The landing page and the web app keep their theme choices separately when they are on different origins.
- Content is in English. Translating the landing page is out of scope in the Language spec.
- The drawings are inlined into the page at build time, which lets their accent take the `primary` token. They are sized by their frames, so the page does not jump. The page does not wait for the mobile app to be released.

## Testing Decisions

- A good test checks behavior, not presentation. The page has no branching or business rules, and the repository's testing rules exclude asserting on copy, layout or classes, so no automated test is added.
- One seam: the built page. It must pass type-check, lint and production build, then be checked in a browser: both themes, a 375px and a desktop width, keyboard navigation, reduced motion, the theme toggle and its persistence after a reload, and both links into the web app.

## Out of Scope

- Lab receipts, and any feature that is not built yet.
- Building the mobile app, store links and a waiting list.
- Pricing, testimonials, blog, newsletter, contact form, analytics.
- Vietnamese content.
- Detecting a signed-in visitor.
- Changes to the web app or the shared theme.

## Further Notes

- The section rhythm takes its idea from [pellica.app](https://pellica.app/). Its copy, artwork, colors and features are not reused.
- The "desktop first" rule covers the web app and UI package. Making the landing page work on phones is an assumption of this spec, because it is public and shared by link.
- The headlines and button labels are proposed copy.
- Check each advertised feature against the running app before writing its text.
