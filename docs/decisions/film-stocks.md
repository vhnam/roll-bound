# Film Stocks decisions

Decisions behind [Film Stocks](../specs/spec-film-stocks.md). The specification already includes them. Newest first.

## Original stock and process-specific exposure recommendations

**2026-12-13, Nam.** Keep `manufacturer` separate from brand and name. Add an optional link to the original film stock for repackaged or respooled products. Preserve the printed Box ISO label alongside numeric low and high values. Store process recommendations as process and recommended shooting ISO pairs, because one stock can recommend different exposure indexes for different development processes. A roll stores the ISO actually used and does not change it when its process is recorded or edited.

## Still and motion-picture formats stay separate

**2026-12-13, Nam.** Store still formats and motion-picture formats in separate lists. Shared gauges such as 35mm must remain distinguishable. Film type describes the emulsion, so a cine negative converted for C-41 remains color negative; its cine gauge and process are recorded separately.

## Catalog naming in the Admin Workspace

**2026-12-11, Nam.** In the Admin Workspace, the list is “Film stock catalog”, the action is “Add catalog stock”, and the form says “Visible to every account.”, so the admin form is never mistaken for the personal one. From the microinteraction review of the workspaces.

## Images deferred, Box ISO stored as a value or range

**2026-12-13, Nam.** Product images are deferred until image storage is chosen. Box ISO is one printed value or a printed range, with whole-number endpoints from 1 to 25,600. A range has an ordered low and high endpoint. The roll's shooting ISO defaults to the single Box ISO value, or the geometric midpoint of a range, and remains editable on the roll.

## Brand as free text

**2026-12-11, Nam.** Brand and manufacturer are text fields, as on cameras and lenses. Rollbound has no brand reference data, and this delivery adds none.
