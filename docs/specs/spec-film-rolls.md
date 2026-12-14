# Film Rolls

A **film roll** is one physical unit of film that a photographer owns: a roll, a cartridge, or a box of sheet film. It is registered from a film stock, which describes the product ([Film Stocks](spec-film-stocks.md)). This specification defines the roll inventory and each roll's lifecycle: storage, loading into a camera, shooting, lab submission and development.

Everything here is in the User Workspace ([Workspaces and Roles](spec-workspaces.md)). An administrator manages their own rolls like any user and has no access to anyone else's.

The decisions behind this specification are recorded in [docs/decisions/film-rolls.md](../decisions/film-rolls.md).

**Desktop first.** As in the rest of the app, phone layouts are deferred.

## Concepts

Three things about a roll are separate and never derived from each other:

| Concept          | Values                                                                          | Comes from                                 |
| ---------------- | ------------------------------------------------------------------------------- | ------------------------------------------ |
| Lifecycle status | In stock, Loaded, Partially exposed, Exposed, Sent to lab, Developed, Discarded | The photographer's actions and corrections |
| Availability     | Available (In stock or Partially exposed) or not                                | The status                                 |
| Expiry status    | Expired, Expires soon (within 3 months), Not expired, Unknown                   | The expiry date and today                  |

And three sensitivities are separate:

| Value                | Belongs to | Meaning                                                         |
| -------------------- | ---------- | --------------------------------------------------------------- |
| Box ISO              | Film stock | Numeric value or range, plus its printed label, such as `320D`. |
| Shooting ISO         | Roll       | ISO value the photographer uses for the roll.                   |
| Push/pull adjustment | Roll       | What the photographer asks the lab for, in stops.               |

Box ISO and process-specific exposure recommendations are stored on the film stock. Each `film_rolls` record stores its own shooting ISO and the process actually used.

Shooting ISO starts at the selected process recommendation when one is available. Otherwise, it starts at the stock's numeric Box ISO when that is one value, or at the geometric midpoint when Box ISO is a range. The photographer can change it. Shooting ISO does not set push or pull; the processing form shows it beside the adjustment as a reference.

## Roll fields

Only film stock, format and status are required. Every other field is optional, so a roll with an unknown history can still be recorded.

### Identification

| Field             | Required | Values and rules                                                                                                                                             |
| ----------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Film stock        | Yes      | A stock the owner can use: see “Film stock rules”.                                                                                                           |
| Format            | Yes      | A still or motion-picture format listed on the stock. Still 35mm and cine 35mm are distinct choices. When the stock lists one format, it is chosen at first. |
| Exposure capacity | No       | Whole number from 1 to 999: the intended number of exposures, such as 36 or 12. For sheet film, the sheets in the box.                                       |
| Notes             | No       | Rich text, the same Tiptap field and 2,000-character limit as gear notes.                                                                                    |

### Acquisition and storage

| Field              | Required | Values and rules                                                                                           |
| ------------------ | -------- | ---------------------------------------------------------------------------------------------------------- |
| Acquisition date   | No       | A date, not in the future.                                                                                 |
| Acquisition source | No       | Text, up to 200 characters, such as a shop, a seller or “Gift”.                                            |
| Purchase price     | No       | Amount and currency for this one roll, with the same rules as the gear purchase price.                     |
| Expiry             | No       | Month and year, such as “03/2027”, as printed on the box. A roll expires after the last day of that month. |
| Storage condition  | No       | Room temperature, refrigerated, frozen or other.                                                           |
| Storage location   | No       | Text, up to 200 characters, such as “Kitchen fridge, top shelf”.                                           |
| Storage notes      | No       | Plain text, up to 1,000 characters.                                                                        |

### Shooting

| Field        | Required | Values and rules                                                                                                                                                    |
| ------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shooting ISO | No       | Whole number from 1 to 25,600. Starts at the stock's Box ISO when it is one value, or at the geometric midpoint of a range, and is the roll's own value after that. |
| Loadings     | No       | The roll's loading sessions: see “Loading sessions”.                                                                                                                |

### Processing

| Field                | Required | Values and rules                                                                                                                                           |
| -------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Development by       | No       | A lab ([Labs](spec-labs.md)), **Self-developed**, or not recorded.                                                                                         |
| Submission date      | No       | A date, not in the future.                                                                                                                                 |
| Process              | No       | C-41, E-6, ECN-2, black-and-white or other. Starts unset when the stock has multiple recommendations; starts at its only recommendation when there is one. |
| Push/pull adjustment | No       | Whole stops from −3 to +3. Starts at 0.                                                                                                                    |
| Lab negative code    | No       | Text, up to 200 characters: the code the lab attached to the returned negative.                                                                            |
| Processing notes     | No       | Plain text, up to 1,000 characters, such as special instructions for the lab.                                                                              |
| Developed date       | No       | A date, not in the future, and not before the submission date.                                                                                             |
| Processing cost      | No       | Amount and currency, with the same rules as the purchase price.                                                                                            |

### Scans

A roll has a list of scans, each one time it was digitized, such as a lab scan and a later home scan. The fields and rules of a scan are in [Scanners](spec-scanners.md): method, who did it (a lab, Self, or not recorded), the scanner used, date, cost and notes. A roll is digitized when it has at least one scan. Developing a roll never adds a scan, and a new scan never changes an earlier one.

- The lab choice and its rules are in [Labs](spec-labs.md): who may choose which lab, archived and closed labs, and the lab's confirmed services shown as a reference while choosing the process and push/pull.
- A roll shows the current name of each lab it names. A change to a lab never changes a roll field.

- A roll's title is its stock's title and format, such as “Kodak Portra 400 · 120”. Rolls with the same title are told apart by a short ID of six letters and digits, such as `A3K7P2`.
- A change to the stock shows on the roll, because the roll shows the stock's current brand, name and specifications. It never changes a roll field: format, shooting ISO, process, push/pull or any other.

### Film stock rules

- When a roll is added, or its stock is changed, the stock must be an active public stock or one of the owner's own active personal stocks.
- A roll keeps an archived stock until the photographer chooses another. The stock choice shows it as the current selection, labelled “Archived”, and it cannot be chosen again after a change.
- A discontinued stock can be chosen like any active stock.

## Loading sessions

A loading session records one time a roll was in a camera. A roll can have several, in different cameras, for example a partially exposed roll reloaded later. A new session never changes an earlier one.

| Field          | Required | Values and rules                                                                            |
| -------------- | -------- | ------------------------------------------------------------------------------------------- |
| Camera         | Yes      | One of the owner's cameras. See “Camera rules”.                                             |
| Loaded date    | No       | A date, not in the future. Starts at today when loading.                                    |
| Unloaded date  | No       | A date, not in the future, and not before the loaded date. Empty while the session is open. |
| Exposed frames | No       | Whole number from 0 to 999, the frames shot in this session.                                |
| Shooting notes | No       | Plain text, up to 1,000 characters.                                                         |

- A session is **open** while the roll is Loaded, and closed once it is unloaded. A roll has at most one open session, and a camera has at most one open session.
- A session records the camera's title and format when it is created or its camera is changed. The roll shows these recorded values, so a later rename of the camera, or marking it no longer owned, does not change the roll's history (AC27 of the gear spec).
- The roll shows the total exposed frames of all its sessions, such as “24 of 36”, when any session has a number.
- Sessions record no lens. Lens use on a roll is a later feature.

### Camera rules

- **Compatible format.** The camera's film format equals the roll's format. A camera whose format is “Depends on the film back” or “Other” accepts every roll format.
- **Free.** The camera has no open session. A camera that takes interchangeable backs still holds one roll at a time in this delivery.
- **Owned.** Loading a roll now needs a camera marked as owned. A previously owned camera can be chosen only for a closed session, when recording a roll's past (see “Recording a past roll”), and is labelled “Previously owned”.
- The camera must belong to the roll's owner. Another account's camera is refused as if it did not exist.

## Lifecycle

### Statuses

| Status            | Meaning                                                            | Available |
| ----------------- | ------------------------------------------------------------------ | --------- |
| In stock          | Unused.                                                            | Yes       |
| Loaded            | In a camera now. Has an open session.                              | No        |
| Partially exposed | Some frames shot, out of the camera, to be used later.             | Yes       |
| Exposed           | Shooting finished, waiting for processing.                         | No        |
| Sent to lab       | Submitted for processing, not yet developed.                       | No        |
| Developed         | Development done.                                                  | No        |
| Discarded         | Taken out of use before finishing, such as damaged or fogged film. | No        |

- Expiry is never a status. An expired roll can be loaded, shot and developed like any other.
- Only Loaded has an open session.

### Actions

Actions follow the usual workflow. Each one changes the status and records its information in one save.

| Action          | From                                    | Asks for                                                                                                        | To                                      |
| --------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Load            | In stock, Partially exposed             | Camera (compatible, free and owned), loaded date, and shooting ISO if not set                                   | Loaded                                  |
| Unload          | Loaded                                  | What happened: Finished, Partially exposed, or Not used. Unloaded date, exposed frames, shooting notes          | Exposed, Partially exposed, or In stock |
| Send to lab     | Exposed, Partially exposed              | Development lab, submission date, process, push/pull, processing notes                                          | Sent to lab                             |
| Mark developed  | Sent to lab, Exposed, Partially exposed | Developed date, processing cost, and the processing fields if not yet recorded, with Self-developed as a choice | Developed                               |
| Add scan        | Sent to lab, Developed                  | The scan fields ([Scanners](spec-scanners.md))                                                                  | No change                               |
| Discard         | Any except Discarded                    | A reason, saved in the notes                                                                                    | Discarded                               |
| Return to stock | Discarded                               | Nothing                                                                                                         | In stock                                |

- Unload closes the open session with its unloaded date, frames and notes. “Not used” keeps the session, so the camera's history still shows it.
- Discarding a Loaded roll closes its session with today's date.
- Mark developed from Exposed or Partially exposed covers self-development and rolls whose submission was not recorded. Sending to a lab never marks a roll developed.
- The camera choice in Load lists the free, compatible, owned cameras first, favorites first, then the other compatible ones disabled with the reason, such as “Has Ilford HP5 Plus loaded”.

### Corrections

The photographer can fix any recorded value without going through the actions.

- On the Edit roll screen, every field can be changed, including the status, and each loading session can be edited, added or removed.
- Setting the status directly never creates or closes steps by itself, except for the open session:
  - Setting the status to Loaded needs one open session, so the screen asks for its camera and loaded date.
  - Setting a Loaded roll to any other status closes its open session, with the unloaded date the photographer gives, or today.
- Every save still checks the camera rules, the film stock rules and the date rules.

### Recording a past roll

When adding rolls, the photographer chooses the starting status. A roll that is already Exposed, Sent to lab, Developed, Partially exposed or Discarded shows the shooting and processing fields for that status, all optional, and can record one past session with any of the owner's cameras, including a previously owned one. No intermediate step is needed.

A roll added as Loaded asks for its camera and loaded date, and opens a session.

## Screens

The sidebar's **Film** group has **Rolls**, **Stocks**, **Labs** and **Scanners**. Stocks, Labs and Scanners are defined in their own specs.

### Rolls

Every roll, in any status. It follows the gear list frame: the header row “Film rolls” with **Add rolls**, search on its own row, the results line with Clear, then one frame.

- **Status** tabs, with counts: Available, Loaded, Exposed, Sent to lab, Developed, Discarded, and All. Available starts selected and holds In stock and Partially exposed, with the status shown on each row.
- Filters: Film stock, Format, Film type, Storage condition, Digitized (yes or no), Expiry status, and Expiry before a chosen month. Sort: added date (newest first, the default), title, expiry, or status date (the date of the latest action).
- Search matches the stock's brand, name and manufacturer, the lab negative code, the name of any lab it names, and the camera title of any session.
- Columns: Roll (title, with the short ID when needed), Status, Expiry with “Expired” or “Expires soon” beside it, Storage, and Camera (the open session's camera, or the latest one).
- A roll whose stock is archived shows “Stock archived” beside its title, and on its details beside the stock's title.
- The row menu offers the actions that its status allows, then Edit, then Delete.
- The list keeps its search, tab, view, filters and order in the query string, as the gear lists do.

**Views of the Available tab.** The tab shows film that can be used, **By stock** (selected first) or **By roll**. The other tabs list rolls only.

- By stock has one row for each film stock and format that has available rolls, such as “Kodak Portra 400 · 120”, ordered by title.
- Columns: Stock and format, In stock count, Partially exposed count, Expired count, and Earliest expiry.
- Counts include every available roll of the row, whatever the search and filters. A row shows when at least one of its rolls matches them.
- A row whose stock is archived shows “Stock archived” beside the stock.
- Selecting a row switches to By roll, filtered to that stock and format.
- By roll is the list described above.
- With nothing available, both views say “No film in stock. Add rolls to see them here.” with **Add rolls**.

**Updating storage for several rolls.** In a list of rolls, each row has a checkbox. With rolls selected, the frame header shows “3 selected” and **Update storage**. It asks for storage condition, location and notes, each with “Keep as is” as the start value, and saves them for every selected roll in one request. If any selected roll changed elsewhere since the list loaded, nothing is saved and the list asks the photographer to try again with the latest values.

### Add rolls

1. Select **Add rolls**, from Rolls or a film stock's details, which chooses the stock.
2. Choose the film stock. The list offers the usable stocks, personal ones marked “Mine”. If the film is missing, **Add film stock** opens the personal stock form and returns with the new stock chosen.
3. Check the format and exposure capacity.
4. Choose the status. It starts at In stock. Other statuses show their fields, as in “Recording a past roll”.
5. Fill in any acquisition and storage fields.
6. Enter the **Quantity**, from 1 to 100. It starts at 1. For sheet film, each roll is one box.
7. Select **Add rolls**. All the rolls are saved in one request, each as its own record with the same values, and the Rolls list opens with “5 rolls of Kodak Portra 400 · 120 added.”

- The form shows only the fields of the chosen status: identification, acquisition and storage always; shooting from Loaded on; processing from Sent to lab on; one scan from Developed on.
- Quantity above 1 is not offered with the status Loaded, because a camera holds one roll.
- Before the first save, choosing a process selects its matching shooting ISO recommendation when available. Without a match, shooting ISO falls back to the numeric Box ISO value or range midpoint.
- Changing the process after the roll is saved never changes its shooting ISO. A photographer can edit either value independently.

### Roll details and Edit roll

- Selecting a roll opens its details: the title, status, expiry status, and its sections, Identification, Acquisition and storage, Shooting with each loading session, and Processing. Sections with nothing recorded are left out, except Shooting and Processing once the roll has reached them.
- The header row offers the actions the status allows, then **Edit**.
- The stock's title links to the stock's details, and each session's camera links to the camera's Edit screen.
- Edit roll is a full screen with the same header row, Save behavior, unsaved-changes prompt, conflict handling and recovery as the gear Edit screens. It shows every section, so that any value can be corrected.

### Camera screens (gear)

- The camera's Edit screen shows a **Film** area with the loaded roll, if any: its title, loaded date and shooting ISO, a link to the roll, and **Unload**.
- Below it, the camera's past sessions are listed, newest first, each with the roll's title, dates and a link to the roll.
- The camera list shows “Loaded” beside a camera with an open session.
- As the gear spec requires once rolls exist, a loaded camera cannot be deleted or marked as no longer owned (409 CAMERA_LOADED), and a camera with any session cannot be deleted (GEAR_HAS_HISTORY). The first session that names a camera sets its `everUsedOnRoll`.

### Deleting a roll

- Delete is in the row menu and below the Edit form. It is for a roll recorded by mistake, and asks for confirmation, naming the roll and saying that the deletion is permanent. To take a real roll out of use, Discard it instead.
- Deleting a roll removes its sessions from the camera's history. The camera's `everUsedOnRoll` stays set.

## Authorization

The API enforces every rule; the web app only decides what is shown.

- Every route needs a session. Every roll and session belongs to one account, and every query is scoped to the caller.
- Another account's roll or camera answers 404 NOT_FOUND, as a missing ID does. The admin role changes nothing.
- A roll write is refused with 400 INVALID_INPUT on `filmStockId` for a stock that is missing, another account's personal stock, or archived and not already the roll's stock.
- A roll write is refused with 400 INVALID_INPUT on `format` for a format the stock does not list, when it lists any. The check is skipped on an edit that changes neither stock nor format.
- A load, or any save that opens a session or changes an open session's camera, is refused:
  - with 400 INVALID_INPUT on `cameraId` for a camera that is missing, another account's, incompatible, or previously owned;
  - with 409 CAMERA_IN_USE when the camera already has an open session.
- An action from a status that does not allow it answers 409 INVALID_STATUS, and changes nothing.
- Dates are checked as listed in the fields.

## API

All writes use a client-generated ID for creation and `expectedVersion` for updates, as the gear routes do, and follow “Unconfirmed writes” in the gear spec. Responses are `Cache-Control: no-store`.

| Method and path                               | Input                                                                                                                 | Success                                                                                                   |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| GET /api/film-rolls                           | Session only                                                                                                          | 200 with all of the caller's rolls, each with its stock summary, its open session and its latest session. |
| GET /api/film-rolls/{id}                      | Session only                                                                                                          | 200 with one roll and all its sessions.                                                                   |
| POST /api/film-rolls                          | `ids` (1 to 100 UUIDs) and every writable field                                                                       | 201 with the saved rolls, in the order of `ids`. All are saved or none.                                   |
| PUT /api/film-rolls/{id}                      | Every writable field, the sessions, and `expectedVersion`                                                             | 200 with the updated roll. Corrections use this route.                                                    |
| POST /api/film-rolls/{id}/actions             | `action` (load, unload, sendToLab, markDeveloped, addScan, discard, returnToStock), its fields, and `expectedVersion` | 200 with the updated roll.                                                                                |
| PUT /api/film-rolls/storage                   | `rolls` (1 to 100 pairs of ID and `expectedVersion`) and the storage fields to change                                 | 200 with the updated rolls. All are saved or none.                                                        |
| DELETE /api/film-rolls/{id}?expectedVersion=… | Last displayed version                                                                                                | 200 with `{id}`.                                                                                          |
| GET /api/gear/cameras/{id}/sessions           | Session only                                                                                                          | 200 with the camera's sessions, open first, then newest first, each with its roll's ID and title.         |

- Shapes, value lists and error codes are defined in `@roll-bound/contracts`, including the new codes CAMERA_IN_USE and INVALID_STATUS. Text, notes and price rules reuse the gear contract's.
- A repeated ID on a create answers 409 ID_IN_USE, as for gear. One used ID refuses the whole `POST`.
- A stale write answers 409 STALE_VERSION.
- The inventory counts are computed in the web app from `GET /api/film-rolls`, as the gear lists compute theirs.

## Persistence

- `film_rolls`: keyed by owner and ID, with every roll field, foreign keys to `film_stocks` and, for development, to `labs`, and `version`. Scans are rows of `film_roll_scans` ([Scanners](spec-scanners.md)).
- `film_roll_sessions`: keyed by owner and ID, with a foreign key to the roll and to the camera, the recorded camera title and format, the session fields, and its own ID.
- Two partial unique indexes make the open-session rules hold under concurrent requests: one open session per roll, and one open session per camera. A losing request gets CAMERA_IN_USE.
- A write to a roll or its sessions runs in one transaction that also checks and sets the camera's state, in the lock order of the gear spec, so a camera deleted or marked no longer owned at the same time loses or wins as a whole.
- Every table has `created_at`, `updated_at` and `deleted_at`, as the other app tables do. Roll IDs are reserved like gear IDs.
- Discarded rolls are rows with that status. Nothing is removed when a roll is discarded.

## Design

This section is a recommendation for the plan, not a requirement.

### Reuse analysis

- **Existing patterns reviewed:** the gear list frame, query-string state, row actions and toasts; the gear Edit screens and their save, conflict and recovery rules; the ID reservations, `version`, purchase price and notes rules; the film stock spec's shared list frame extraction.
- **Chosen approach:** Reuse and extend.
  - The list frame that the film stock spec moves to `shared/` serves both Rolls views. Row selection for Update storage is added to it as an option.
  - The lifecycle is one table of allowed actions per status in `@roll-bound/contracts`, read by the API to validate and by the web app to offer actions. No state machine library.
  - The `film-rolls` feature owns the roll screens. The camera's Film area is a component of the `film-rolls` feature that the camera Edit route places on the page, since features do not import each other.
  - The API `film-rolls` module calls a small gear method to check and set a camera's state, rather than reading gear tables directly.
- **Duplication risk:** Low.

## Acceptance criteria

| ID   | Action                                                                                                                               | Observable result                                                                                                   |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| FR1  | Add 5 rolls of a public stock and 2 of a personal stock.                                                                             | 7 separate rolls. By stock shows 5 and 2 under their stocks. Each can be edited and moved on its own.               |
| FR2  | Add a roll with only stock and format.                                                                                               | It saves as In stock.                                                                                               |
| FR3  | Add an expired roll and one expiring next month.                                                                                     | They show “Expired” and “Expires soon”, stay In stock, and are counted as available. The expired one can be loaded. |
| FR4  | Load a 120 roll into a 35mm camera, into a camera that is loaded, into a previously owned camera, and into another account's camera. | Each is refused, with the reasons in Camera rules. Nothing changes.                                                 |
| FR5  | Load a roll into a free, compatible, owned camera.                                                                                   | The roll is Loaded. By stock no longer counts it. The camera's Edit screen and list show it.                        |
| FR6  | Two requests load two rolls into the same camera at the same time.                                                                   | One succeeds. The other gets CAMERA_IN_USE.                                                                         |
| FR7  | Unload a roll as Partially exposed with 10 frames, then load it into another camera and unload it as Finished with 26.               | Two sessions, both kept, with “36 frames”. The roll is Exposed. Each camera lists its session.                      |
| FR8  | Unload a roll as Not used.                                                                                                           | It is In stock again and counted as available. The session stays on the camera's history.                           |
| FR9  | Shoot a 400 stock at shooting ISO 800, then send it to a lab with push/pull 0 and another process.                                   | The roll keeps shooting ISO 800, push/pull 0 and its process. Nothing is pushed automatically.                      |
| FR10 | Send a roll to a lab, then mark it developed.                                                                                        | It is Sent to lab until marked developed, and is listed under each tab in turn. Lab, dates and cost are kept.       |
| FR11 | Discard a Loaded roll, then look for it.                                                                                             | Its session is closed. It is under Discarded with its history, and never counted as available.                      |
| FR12 | Add a past roll as Developed, with one session on a previously owned camera.                                                         | It saves with no intermediate statuses. The camera is labelled “Previously owned” on the roll.                      |
| FR13 | Correct a Developed roll's lab, a session's dates, and its status back to Exposed.                                                   | Each correction saves without an action. Session rules still apply.                                                 |
| FR14 | Rename a camera used in a session, and change the roll's stock's Box ISO and process.                                                | The session shows the recorded camera title. The roll's shooting ISO, process and push/pull do not change.          |
| FR15 | Archive a stock that rolls use.                                                                                                      | The rolls keep it, labelled “Stock archived”. It cannot be chosen for new rolls.                                    |
| FR16 | Update storage for 3 selected rolls, one of which changed on another device.                                                         | Nothing is saved, and the list asks to try again. After reloading, the update saves for all 3.                      |
| FR17 | Another account, an administrator included, requests, edits, loads or deletes a roll it does not own.                                | 404 NOT_FOUND. Nothing changes.                                                                                     |
| FR18 | Try to delete or mark no longer owned a loaded camera, then delete a camera with past sessions.                                      | CAMERA_LOADED, then GEAR_HAS_HISTORY.                                                                               |

## Verification

- **API tests (Vitest):** FR4, FR6, FR17, FR18, every action from an allowed and a refused status, a 100-roll add that fails on one used ID and saves nothing, the storage update all-or-nothing, and correction rules for the open session.
- **Contract tests:** the action table, date order, shooting ISO, capacity, frames and push/pull bounds.
- **Web end-to-end (Playwright):** FR1 to FR3, FR5, FR7 to FR16.

## Out of scope

Lab accounts and integration, lab orders and batches, frame-level exposures, lens use on a roll, negative archives, scan files and digital assets, galleries, expiry notifications, purchase suggestions, cost analytics, bulk film loading and respooling, an audit log of changes, and more than one roll loaded in a camera with interchangeable backs.

Future receipt tracking and its relationship to roll and scan costs are outlined in [Lab Receipts](spec-lab-receipts.md). They do not block this specification.
