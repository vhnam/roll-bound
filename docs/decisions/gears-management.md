# Gears Management decisions

Decisions that amend [Gears Management](../specs/spec-gears-management.md). The specification already includes them. Newest first.

## Details screens, and Cancel on Edit

**2026-12-12, Nam.** A name in the list opens a read-only details screen, not the Edit screen. Add and Edit return to it, Edit has Cancel, and Delete is on the details screen instead of the Edit screen.

## Nothing is filled from a lens name

**2026-12-12, Nam.** A lens model or built-in lens name no longer fills focal length and maximum aperture; the photographer types them. AC8 is removed, and the other IDs keep their numbers.

## No reading of the optics fields

**2026-12-12, Nam.** Focal length and maximum aperture show only their help text, not how the value was read, such as “Prime, 50 mm”. AC9 and “Entering a prime or a zoom” changed to match.

## Mounts from the mount catalog

**2026-12-12, Nam.** Mount choice, matching and management follow [Mounts](../specs/spec-mounts.md): personal mounts, Unknown mount instead of Other, formats only as a hint, and a mount filter on cameras. AC28 moved to that specification.

## Ownership: All

**2026-12-11, Nam.** The Ownership filter also offers All, which shows owned and previously owned gear together. Ownership starts at All, and Clear returns it to All. The list keeps its applied search, filters and order in the query string, such as `?ownership=owned&format=120`, so Back, a reload and a link keep them, and the breadcrumb back to the list opens it as the photographer left it. Under All, the list adds an Ownership column, so the rows can be told apart. Claude Opus 5.5 changed Camera list, Lens list, AC16, AC21, List controls, Row actions, the empty states and verification case 24 at Nam's request in chat.

## List frame

**2026-12-11, Nam.** The camera and lens lists follow a pull-request list layout: search on its own row, then the results line, then one frame. The frame header holds Ownership as tabs with their counts at the left, and Format or Mount and Favorites only at the right. The table or empty message sits inside the frame. The table shows no visible column headings; a Sort menu at the end of the frame header chooses the value and the direction. Format and Mount open a list with a field that narrows the choices. With no gear, the search, the tabs (all 0) and the frame stay, and the header row keeps the add action. This replaces the Ownership dropdown, the one-row arrangement and the rule that hides search and filters when there is no gear.

## Submit button names

**2026-12-11, Nam.** The button in the header row names what it does: “Add camera” or “Add lens” on the Add screens, and “Save changes” on the Edit screens. While saving it shows a spinner and “Saving…”, and keeps its width. Where this document says Save for that button, it means this button.

## 35mm by default

**2026-12-11, Nam.** On Add camera, the film format starts at 35mm, because most cameras photographers log are 35mm. The lens type still starts with nothing selected. Claude Opus 5.5 changed AC1 and verification cases 2 and 4 at Nam's request in chat.

## Notes as rich text

**2026-12-06, Nam.** Notes use a Tiptap rich-text field. The wire value stays a nullable string: the Markdown text that the field writes. Claude Opus 5.5 changed this specification at Nam's request in chat, in place of Astra, for this change only. See “Notes field”.

## Desktop first

**2026-12-04, Nam.** Phone layouts and phone checks in this document, including the 320-pixel check, are deferred to a later design pass. Do not plan, build or test them in the first delivery. The app shell specification, which is not in this repository, defines the Gear navigation.
