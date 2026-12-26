# Film Stocks

A **film stock** is a film product, such as Kodak Portra 400 or a respooled cinema film. It describes the film, not a roll anyone owns. Film rolls, the physical film a photographer owns, are defined in [Film Rolls](spec-film-rolls.md).

This specification defines the film stock catalog and the personal film stocks. It depends on [Workspaces and Roles](spec-workspaces.md): the public catalog is maintained in the Admin Workspace, and everything else is in the User Workspace.

The decisions behind this specification are recorded in [docs/decisions/film-stocks.md](../decisions/film-stocks.md).

**Desktop first.** As in the rest of the app, phone layouts are deferred.

## Scope

In scope:

- The public film stock catalog, maintained by administrators.
- Personal film stocks, created by a photographer for film the catalog does not have.
- Discovering film stocks: one list of public and personal stocks, with search, filters and a details screen.

## Film stocks

### Scopes

| Scope    | Owner       | Who can see it          | Who can change it                      |
| -------- | ----------- | ----------------------- | -------------------------------------- |
| Public   | The system  | Every signed-in account | Administrators, in the Admin Workspace |
| Personal | One account | Its owner only          | Its owner, in the User Workspace       |

- Public and personal stocks have the same fields and the same validation. One set of rules serves both; only the scope and who may write differ.
- A photographer cannot publish a personal stock to the catalog, and an administrator cannot see or change anyone's personal stocks. An administrator's own personal stocks work as for any user.
- Creating a personal stock needs no approval. It can be used for a roll as soon as it is saved.
- A personal stock may have the same brand and name as a public one. Nothing detects or merges duplicates.

### Fields

Only brand and name are required, so a stock with unknown specifications can still be recorded.

| Field                   | Required | Values and rules                                                                                                                                                                                                                         |
| ----------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Brand                   | Yes      | Text, up to 200 characters. The label on the box, such as “Cinestill” or “Kodak”.                                                                                                                                                        |
| Name                    | Yes      | Text, up to 200 characters, such as “Portra 400”.                                                                                                                                                                                        |
| Manufacturer            | No       | Text, up to 200 characters. Who actually made the film, when known. Kept apart from brand, for rebranded and respooled film, such as ORWO NC500 made by InovisCoat GmbH.                                                                 |
| Original stock          | No       | Link to the film stock this product was repackaged or respooled from, when known, such as Cinestill 800T to Kodak Vision3 500T.                                                                                                          |
| Film type               | No       | Color negative, black-and-white negative, color reversal, black-and-white reversal, or other. Starts at color negative when adding a stock.                                                                                              |
| Box ISO                 | No       | Numeric low and high values from 1 to 25,600, plus the printed label, such as `320D` or `100-400`. For a single value, both endpoints are equal.                                                                                         |
| Formats                 | No       | Choose one family: Still (135, 120, 110, 127 or sheet) or Motion-picture (8mm, Super 8, 16mm, Super 16, 35mm, Super 35 or 65mm). A stock cannot use both families. The form starts at Still and shows only that family's format choices. |
| Process recommendations | No       | Zero or more process and shooting ISO pairs. Each process appears once; the shooting ISO is optional. Starts with C-41; its ISO follows Box ISO or the midpoint of a range.                                                              |
| Color balance           | Yes      | Daylight, tungsten, or unspecified. Starts at unspecified.                                                                                                                                                                               |
| Production status       | Yes      | In production, discontinued, or unknown. Starts at unknown.                                                                                                                                                                              |
| Description             | No       | Rich text, with the same Tiptap field and 2,000-character Markdown limit as gear notes.                                                                                                                                                  |
| Product website         | No       | An `https://` address, up to 500 characters. Opens in a new tab.                                                                                                                                                                         |
| Product images          | No       | See “Product images”.                                                                                                                                                                                                                    |
| Status                  | Yes      | Active or archived. Starts at active. Set by Archive and Restore, not by the form.                                                                                                                                                       |

- A public stock can link only to a public original stock. A personal stock can link to a public stock or its owner's personal stock.
- Manufacturer records who made the film. Original stock links to the film product the brand repackaged or respooled; it can be left empty when unknown.
- Box ISO keeps both numeric values for filtering and defaults, and the exact printed label for display. A label suffix such as `D` does not change the numeric ISO.
- Process recommendations record stock-specific exposure ISO by development process. They do not change the ISO already recorded on a roll.
- A stock holds nothing about a particular roll: no purchase, expiry, storage, shooting ISO or shooting details. Those belong to the roll.
- Production status and status are independent. A discontinued stock stays active and can be chosen for new rolls, because photographers still own and buy discontinued film. Only archiving removes a stock from new rolls.
- A stock uses one format family: still or motion-picture. “Depends on the film back” and “Other” remain camera-only formats.
- The form presents a single Still or Motion-picture choice. It shows only the selected family's format choices. Changing family clears selected formats from the previous family.
- Film type starts at Color negative. Process recommendations start with C-41 and no recommended ISO until Box ISO is entered. The C-41 ISO then defaults to the single Box ISO value or the geometric midpoint of a range; the photographer can edit it.
- A stock's title is brand and name, such as “Kodak Portra 400”.

### Product images

- Up to four images per stock, in JPEG, PNG or WebP, each up to 5 MB. The first is the cover shown in lists.
- Each image's text alternative is the stock's title, with its position, such as “Kodak Portra 400, image 2 of 3”.
- Images are deferred to a later delivery, once image storage is chosen. Until then the field is not on the form, and lists show no image.

### Archive and restore

- Archive takes a stock out of discovery and out of the stock choice when registering a roll. It changes nothing on rolls that already use it.
- An archived stock is never deleted. Rolls that use it still show it, with the label “Stock archived”, and its details screen still opens from those rolls.
- Restore makes it active again.
- An administrator archives and restores public stocks. A photographer archives and restores their own personal stocks.
- No stock is ever permanently deleted, so a roll can never lose its stock.

### Changing a stock

A change to a stock shows on every roll that uses it, because a roll shows its stock's current brand, name and specifications. It never changes what the roll recorded itself: format, shooting ISO, process, expiry or any other roll field (see the film rolls spec).

## Discovering film stocks (User Workspace)

The sidebar has a **Film** group with **Rolls**, **Stocks**, **Labs** and **Scanners**. Stocks opens one list of every stock the photographer can use.

### Stock list

- It follows the gear list frame: the header row with the title “Film stocks” and **Add film stock**, search on its own row, the results line with Clear, then one frame.
- The frame header holds **Source** tabs at the left, with their counts: All, Catalog, Mine and Archived. All starts selected. At the right are the filters and the Sort menu.
- Rows are grouped by brand. A group appears where the sorted list first meets its brand, and the sort holds inside it. The group heading names the manufacturer when every stock in it has the same one that differs from the brand.
- The list pages like the gear lists: 10 stocks by default, with 20 and 50 to choose. The page and size are in the address, and a changed search, filter or sort goes back to the first page. A brand split across pages has its heading on each.
- Each row shows the source, so a public and a personal stock with the same name can be told apart: a “Mine” badge on personal stocks.
- Columns: Stock (name, with a “Discontinued” badge when it applies), ISO, Type, Formats. Formats are labelled Still or Cine only when the stock has motion-picture formats. Process and production status are on the stock’s details, and stay as a filter and a sort.
- Process shows process names when there are one or two recommendations. With more than two, it shows each process with its recommended ISO when set, in the form “C-41 · ISO 200”.
- Discontinued stocks show “Discontinued” in Production status and are otherwise listed like any other.
- The list keeps its search, Source, filters and order in the query string, as the gear lists do.

| Control   | Behavior                                                                                                                                           |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Search    | On Enter or the Search button. Matches brand, name and manufacturer, ignoring case and extra spaces.                                               |
| Film type | Single choice, starts at All.                                                                                                                      |
| Format    | Single choice, starts at All. Still and cine formats are separate choices. A stock matches when the corresponding format list includes the choice. |
| ISO       | Single choice of the Box ISO values present, starts at All.                                                                                        |
| Process   | Single choice, starts at All.                                                                                                                      |
| Sort      | Title (default), ISO, or production status, ascending or descending. Ties break by title, then ID.                                                 |

- A filter shows only values present in the stocks under the current Source tab, and only when it has at least two values.
- All, Catalog and Mine show no archived stocks. Archived lists only the photographer's own archived personal stocks, labelled “Archived”. Archived public stocks never appear here.
- Each row under Archived has a **Restore** button, and its row menu has Restore too. Restore offers Undo, as Archive does. The restored row fades out, except under reduced motion, and focus moves to the next row, or to the Archived tab when no row is left.
- With nothing archived, the Archived tab says “No archived film stocks. Stocks you archive show up here.”
- States follow the gear lists: loading placeholders, no matches with Clear, and a load failure with Retry. With no stocks at all, the list says “No film stocks yet. Add your own to see it here.”

### Stock details

Selecting a stock opens its details screen: title, every field that is set, and the source. Unset fields are left out, except type, ISO and process, which show “Not set”. Process recommendations use the same compact display rule as the list: names only for one or two recommendations, and process plus recommended ISO for more than two.

| Source             | Actions                                                  |
| ------------------ | -------------------------------------------------------- |
| Public, active     | **Add rolls**                                            |
| Public, archived   | None. A note says “This film stock was archived.”        |
| Personal, active   | **Add rolls**, **Edit**, **Archive**                     |
| Personal, archived | **Restore**. A note says “You archived this film stock.” |

**Add rolls** opens Add rolls, defined in the film rolls spec, with this stock already chosen.

### Personal stock screens

- Add film stock and Edit film stock are full screens, with the same header row, Save behavior, unsaved-changes prompt, conflict handling and recovery as the gear Add and Edit screens. Their main actions are **Add film stock** and **Save changes**.
- After an add, the Edit screen of the new stock opens, as for gear.
- Archive and Restore save immediately and offer Undo, like Mark as no longer owned in the gear lists.

## Catalog management (Admin Workspace)

The Admin Workspace sidebar has **Film stocks**. It lists only public stocks, active and archived.

- The same list frame, with **Status** tabs: All, Active and Archived, and the same search, filters and Sort as the user list.
- The list title is “Film stock catalog”. Its add action and the Add screen's title and main action are **Add catalog stock**, so they never read like the personal **Add film stock**.
- Add and Edit use the same form as personal stocks. Above its fields, the form says “Visible to every account.” Everything created here is public.
- Each row menu has Edit, and Archive or Restore. Archive and Restore save immediately and offer Undo.
- The Admin Edit screen also offers Archive or Restore in its header and shows the current Active or Archived status. The screen stays open after a status change. Save or discard an unsaved draft before changing status. A pending or unconfirmed status change blocks form edits and Save until it is resolved; Undo and Check again follow the row-action rules.
- The Archive confirmation says how many rolls use the stock, across all accounts, as a number only: “Used on 42 rolls. They keep it.” It names no account.
- Saving a public stock makes it available to every account on their next load of the list.

## Authorization

The API enforces every rule below; the web app's checks only decide what is shown.

- Every route needs a session.
- `/api/admin/film-stocks` routes need the `admin` role, as the workspaces spec defines. They read and write public stocks only.
- `/api/film-stocks` writes create and change personal stocks only. The scope and owner come from the session, never from the request. A request that names a public stock's ID for an update gets 404 NOT_FOUND.
- A personal stock of another account answers 404 NOT_FOUND, as a missing ID does.
- The film rolls spec defines which stocks a roll may use.

## API

All writes use a client-generated ID for creation and `expectedVersion` for updates, as the gear routes do, and follow “Unconfirmed writes” in the gear spec. Responses are `Cache-Control: no-store`.

| Method and path                 | Who         | Input                                                | Success                                                                                                |
| ------------------------------- | ----------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| GET /api/film-stocks            | Any account | Session only                                         | 200 with active public stocks and all of the caller's personal stocks, each with `scope` and `status`. |
| GET /api/film-stocks/{id}       | Any account | Session only                                         | 200 with a public stock, archived included, or the caller's personal stock.                            |
| POST /api/film-stocks           | Any account | ID and every writable field                          | 201 with the saved personal stock.                                                                     |
| PUT /api/film-stocks/{id}       | Owner       | Every writable field, `status` and `expectedVersion` | 200 with the updated personal stock. Archive and Restore are this route with a new `status`.           |
| GET /api/admin/film-stocks      | Admin       | Session only                                         | 200 with every public stock, active and archived, each with `rollCount`.                               |
| GET /api/admin/film-stocks/{id} | Admin       | Session only                                         | 200 with one public stock, archived included.                                                          |
| POST /api/admin/film-stocks     | Admin       | ID and every writable field                          | 201 with the saved public stock.                                                                       |
| PUT /api/admin/film-stocks/{id} | Admin       | Every writable field, `status` and `expectedVersion` | 200 with the updated public stock.                                                                     |

- The request and response shapes, value lists and error codes are defined in `@roll-bound/contracts`. Stock and roll writes reuse the existing text, notes and purchase rules from the gear contract.
- A repeated ID on a create answers 409 ID_IN_USE, as for gear.
- A stale write answers 409 STALE_VERSION.
- `rollCount` counts rolls of every account that use the stock, deleted rolls excluded. It is the only cross-account value, and only administrators get it.

## Persistence

- One `film_stocks` table holds both scopes. `owner_id` is null for a public stock and the account's user ID for a personal one. A check constraint keeps `owner_id` and the scope in step. `format_family` records whether the stock uses still or motion-picture formats, and a check constraint rejects formats from the other family.
- The table has `created_at`, `updated_at`, `deleted_at` and `version`, as the other app tables do. Stocks are never deleted, so `deleted_at` stays null.

## Design

This section is a recommendation for the plan, not a requirement.

### Reuse analysis

- **Existing patterns reviewed:** the gear list frame, list controls, query-string state and row actions in `features/gear/common`; the gear Add and Edit screens and their save, conflict and recovery rules; the notes field; `ownedGearFields`, `optionalText` and the purchase schema in contracts; `ownedGearColumns`, ID reservations and `oneOf` in the API; the mounts' active and retired status.
- **Chosen approach:** Extract, then reuse.
  - Move the generic list frame (search, results line, tabs, filters, Sort menu, query-string state, toasts) from `features/gear/common` to `shared/`, because features do not import each other and film stocks and film rolls need the same frame. Gear then uses it from there.
  - Move the text, notes and purchase schema helpers from `contracts/src/gear` to a common contracts module.
  - Keep still-film formats in the shared `STILL_FILM_FORMATS` contract list and motion-picture formats in a separate list. Each stock selects one format family.
  - One `film-stocks` feature serves both workspaces: one form, one schema, one list; the admin routes pass the admin API and the Status tabs.
  - One `film-stocks` API module with a service shared by the user and admin controllers, which differ only in scope and guard.
- **Reasoning:** public and personal stocks are one concept with two owners.
- **Duplication risk:** Medium until the list frame is extracted, Low after.

## Acceptance criteria

| ID   | Action                                                                                              | Observable result                                                                                                                                         |
| ---- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FS1  | An administrator adds a public stock in the Admin Workspace.                                        | Every account sees it under Catalog on its next load, and can add rolls of it.                                                                            |
| FS2  | A `user` calls each admin film stock route, through the proxy and straight at the API.              | 403 FORBIDDEN. Nothing changes.                                                                                                                           |
| FS3  | A `user` sends an update for a public stock's ID to `/api/film-stocks/{id}`.                        | 404 NOT_FOUND. Nothing changes.                                                                                                                           |
| FS4  | A photographer adds a personal stock with only brand and name, then adds rolls of it.               | Both save. No approval is asked for. The stock shows “Mine”, Color negative, no Box ISO and C-41 with no recommended ISO.                                 |
| FS5  | Another account requests that personal stock, lists stocks, or adds a roll with its ID.             | 404 for the stock. It is not in the list. The roll is refused on `filmStockId`.                                                                           |
| FS6  | A photographer searches and filters stocks by type, format, ISO and process, under each Source tab. | Only stocks meeting every condition show, with correct counts. Archived public stocks never show.                                                         |
| FS7  | An administrator archives a public stock that rolls use.                                            | It leaves discovery and the stock choice. Existing rolls keep it, labelled “Stock archived”, and its details open from them. Restoring it brings it back. |
| FS8  | A stock is marked discontinued and stays active.                                                    | It is still listed and can be chosen for new rolls, labelled “Discontinued”.                                                                              |
| FS9  | A photographer archives a personal stock, then restores it from the Archived tab.                   | Same as FS7, for their own stocks. It moves between Mine and Archived, with counts to match, and Undo is offered.                                         |
| FS10 | A `user` opens the app.                                                                             | Nothing of film stock management from the Admin Workspace loads, as the workspaces spec requires.                                                         |

## Verification

- **API tests (Vitest):** FS2, FS3, FS5, stale versions, and `rollCount` only on admin routes.
- **Contract tests:** Box ISO point and range values, ordered endpoints, shooting ISO default, `https://` only.
- **Web end-to-end (Playwright):** FS1, FS4, FS6 to FS9, and the Add film stock round trip from Add rolls.
- FS10 is checked with the workspaces resource isolation test.

## Out of scope

Submissions from users to the catalog, approval and moderation, duplicate detection and merging, syncing with external catalogs, ratings and reviews, recommendations, prices and availability, emulsion and manufacturing history, a brand catalog, and film rolls, which have their own spec.
