# Film Rolls

A **film roll** is one physical unit of film that a photographer owns: a roll, a cartridge, or a box of sheet film. It is registered from a film stock, which describes the product ([Film Stocks](spec-film-stocks.md)). This specification defines the roll inventory and each roll's lifecycle: loading into a camera, shooting, lab submission and development.

Everything here is in the User Workspace ([Workspaces and Roles](spec-workspaces.md)). An administrator manages their own rolls like any user and has no access to anyone else's.

The decisions behind this specification are recorded in [docs/decisions/film-rolls.md](../decisions/film-rolls.md).

**Desktop first.** As in the rest of the app, phone layouts are deferred.

## Concepts

Three things about a roll are separate and never derived from each other:

| Concept          | Values                                                        | Comes from                                 |
| ---------------- | ------------------------------------------------------------- | ------------------------------------------ |
| Lifecycle status | In stock, Loaded, Exposed, Sent to lab, Developed, Discarded  | The photographer's actions and corrections |
| Availability     | Available (In stock) or not                                   | The status                                 |
| Expiry status    | Expired, Expires soon (within 3 months), Not expired, Unknown | The expiry date and today                  |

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
| Notes             | No       | Rich text, the same Tiptap field and 2,000-character limit as gear notes. Storage details can be recorded here.                                              |

### How you got it

| Field            | Required | Values and rules                                                                                                                                                                        |
| ---------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Date received    | No       | The date the photographer bought or received the film. It cannot be in the future.                                                                                                      |
| Where you got it | No       | A shop, seller, person or other source. Text, up to 200 characters, such as “B&H Photo” or “Gift”. Suggests the sources on your rolls, most used first; any other text is allowed.      |
| Purchase price   | No       | The amount and currency paid for one roll, with the same rules as the gear purchase price.                                                                                              |
| Expiry           | No       | The year and, when known, the month printed on the box, such as “03/2027” or “2027”. The field can also be left empty. A roll with a month and year expires after the month's last day. |

The expiry status for a roll with only an expiry year is not yet decided. Do not infer or save a month that the photographer did not provide.

All fields in this section are optional. On Add rolls, show “Price per roll” beside the purchase price so the photographer knows it is not the total for the quantity entered. Leave it empty when the price is unknown or does not apply.

### Shooting

| Field        | Required | Values and rules                                                                                                                                    |
| ------------ | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Shooting ISO | No       | Whole number from 1 to 25,600. Its initial value follows the process recommendation or Box ISO rules in “Concepts”. The photographer can change it. |
| Loading      | No       | The camera and shooting details for the roll: see “Loading”.                                                                                        |

### Processing

| Field                | Required | Values and rules                                                                                                                                           |
| -------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Development by       | No       | A lab ([Labs](spec-labs.md)), **Self-developed**, or not recorded.                                                                                         |
| Submission date      | No       | A date, not in the future.                                                                                                                                 |
| Development process  | No       | C-41, E-6, ECN-2, black-and-white or other. Starts unset when the stock has multiple recommendations; starts at its only recommendation when there is one. |
| Push/pull adjustment | No       | Whole stops from −3 to +3. Starts at 0.                                                                                                                    |
| Lab negative code    | No       | Text, up to 200 characters: the code the lab attached to the returned negative.                                                                            |
| Processing notes     | No       | Plain text, up to 1,000 characters, such as special instructions for the lab.                                                                              |
| Developed date       | No       | A date, not in the future, and not before the submission date.                                                                                             |
| Processing cost      | No       | Amount and currency, with the same rules as the purchase price.                                                                                            |

- When **Development by** is Self-developed, Submission date and Lab negative code are not needed. If either field already has a value, keep it visible and editable so the photographer can review or clear it. Changing Development by never silently erases either field.
- Processing cost is for development. If a lab gives only one combined price for development and scanning, leave both individual cost fields empty; do not enter the same amount twice. A combined price can be recorded on a receipt ([Lab Receipts](spec-lab-receipts.md)).

### Scans

A roll has a list of scans, each recording one time its negatives were digitized, such as a lab scan and a later home scan. A scan records the work, not image files. The fields and rules, including how to choose the lab and scanner model, are in [Scanners](spec-scanners.md). A roll is digitized when it has at least one scan. Developing a roll never adds a scan, and a new scan never changes an earlier one.

- The lab choice and its rules are in [Labs](spec-labs.md): who may choose which lab, archived and closed labs, and the lab's confirmed services shown as a reference while choosing the process and push/pull.
- A roll shows the current name of each lab it names. A change to a lab never changes a roll field.

- A roll's title is its stock's title and format, such as “Kodak Portra 400 · 120”. Each roll has a generated short ID of six letters and digits, such as `A3K7P2`. The short ID is unique within the photographer's account, remains stable, and is separate from the UUID used by the API.
- A change to the stock shows on the roll, because the roll shows the stock's current brand, name and specifications. It never changes a roll field: format, shooting ISO, process, push/pull or any other.

### Film stock rules

- When a roll is added, or its stock is changed, the stock must be an active public stock or one of the owner's own active personal stocks.
- A roll keeps an archived stock until the photographer chooses another. The stock choice shows it as the current selection, labelled “Archived”, and it cannot be chosen again after a change.
- A discontinued stock can be chosen like any active stock.

## Loading

A roll has at most one loading record: the camera used, dates and shooting details. Reloading a roll after it has been unloaded is outside this delivery.

| Field          | Required | Values and rules                                                                            |
| -------------- | -------- | ------------------------------------------------------------------------------------------- |
| Camera         | Yes      | One of the owner's cameras. See “Camera rules”.                                             |
| Loaded date    | No       | A date, not in the future. Starts at today when loading.                                    |
| Unloaded date  | No       | A date, not in the future, and not before the loaded date. Empty while the session is open. |
| Exposed frames | No       | Whole number from 0 to 999, the frames shot on this roll.                                   |
| Shooting notes | No       | Plain text, up to 1,000 characters.                                                         |

- A loading record is **open** while the roll is Loaded, and closed once it is unloaded. A camera has at most one open loading record.
- The loading record captures the camera's title and format when it is created. The roll shows these recorded values, so a later rename of the camera, or marking it no longer owned, does not change the roll's history (AC27 of the gear spec).
- The roll shows its exposed frames against its exposure capacity, such as “24 of 36”, when both are recorded.
- Loading a roll into an interchangeable camera offers optional **Lenses**, any number up to 20 (changed 2026-12-28): owned lenses with the camera's mount, favorites first and marked “Same mount”, with the note from [Mounts](spec-mounts.md). **Show lenses with other mounts** adds the rest. A camera with Unknown mount lists every owned lens. A fixed camera has no choice.
- The loading record keeps each lens name and the camera and lens mount names as they were, so a later rename does not change them. A past roll does not record lenses yet. Edit roll can change them at any status (changed 2026-12-30).
- **Change lenses** on a loaded roll in an interchangeable camera replaces the list of its open loading record, with the same choices as loading (added 2026-12-28). The record does not say which frames a lens took. After unloading, only Edit roll changes it: the choices are those of loading, with previously owned lenses too, and a lens already recorded keeps its recorded names.

### Camera rules

- **Compatible format.** The camera's film format equals the roll's format. A camera whose format is “Depends on the film back” or “Other” accepts every roll format.
- **Free.** The camera has no open session. A camera that takes interchangeable backs still holds one roll at a time in this delivery.
- **Owned.** Loading a roll now needs a camera marked as owned. A previously owned camera can be chosen only for a closed loading record, when recording a roll's past (see “Recording a past roll”), and is labelled “Previously owned”.
- The camera must belong to the roll's owner. Another account's camera is refused as if it did not exist.

## Lifecycle

### Statuses

| Status      | Meaning                                                            | Available |
| ----------- | ------------------------------------------------------------------ | --------- |
| In stock    | Unused.                                                            | Yes       |
| Loaded      | In a camera now. Has an open session.                              | No        |
| Exposed     | Shooting finished, waiting for processing.                         | No        |
| Sent to lab | Submitted for processing, not yet developed.                       | No        |
| Developed   | Development done.                                                  | No        |
| Discarded   | Taken out of use before finishing, such as damaged or fogged film. | No        |

- Expiry is never a status. An expired roll can be loaded, shot and developed like any other.
- “Expires soon” is not shown on an Exposed, Sent to lab, Developed or Discarded roll, as it can no longer be shot. “Expired” and the expiry date are still shown. The Expiry status filter treats such a roll as Not expired, not as Expires soon.
- Only Loaded has an open session.

### Actions

Actions follow the usual workflow. Each one changes the status and records its information in one save.

| Action          | From                   | Asks for                                                                                                        | To          |
| --------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------- | ----------- |
| Load            | In stock               | Camera (compatible, free and owned), loaded date, and shooting ISO if not set                                   | Loaded      |
| Unload          | Loaded                 | Unloaded date, exposed frames, shooting notes                                                                   | Exposed     |
| Send to lab     | Exposed                | Development lab, submission date, process, push/pull, processing notes                                          | Sent to lab |
| Mark developed  | Sent to lab, Exposed   | Developed date, processing cost, and the processing fields if not yet recorded, with Self-developed as a choice | Developed   |
| Add scan        | Sent to lab, Developed | The scan fields ([Scanners](spec-scanners.md))                                                                  | No change   |
| Discard         | Any except Discarded   | A reason, saved in the notes                                                                                    | Discarded   |
| Return to stock | Discarded              | Nothing                                                                                                         | In stock    |

- Unload closes the loading record with its unloaded date, frames and notes and marks the roll Exposed, including when not all frames were used.
- Discarding a Loaded roll closes its session with today's date, the photographer's own day. The client sends it as `unloadedDate`, because the server does not know their time zone; the server's UTC day is the fallback.
- Mark developed from Exposed covers self-development and rolls whose submission was not recorded. Sending to a lab never marks a roll developed.
- Add scan on a Sent to lab roll records a completed scan reported by the lab; it does not confirm development or change the roll's status. The scan form explains that the photographer must use **Mark developed** separately when development is confirmed.
- The camera choice in Load lists the free, compatible, owned cameras first, favorites first, then the other compatible ones disabled with the reason, such as “Has Ilford HP5 Plus loaded”.

### Self-develop and self-scan

- To record self-development of an Exposed roll, choose **Mark developed** and select **Self-developed** under **Development by**. The photographer can record the **Development process**, developed date, push/pull adjustment, cost and notes. These fields are optional. Submission date and lab negative code can be left empty.
- To record a self-scan, choose **Add scan** on a Sent to lab or Developed roll. Select **Self** under **Done by**. Choose **Scanner** or **Camera** as the method. For Scanner, select the scanner model if known. Date, cost and notes are optional. See [Scanners](spec-scanners.md) for scan fields and rules.
- Development and scanning are separate records. Marking a roll developed does not add a scan. Adding a scan does not change the roll's status. The photographer can also record an already developed roll directly and add a scan later.

### Corrections

The photographer can fix any recorded value without going through the actions.

- On the Edit roll screen, every field can be changed, including the status, and the loading record can be edited or added to correct a mistake. A roll cannot have more than one loading record.
- A Loaded roll must have an open loading record. The photographer can correct the loaded date.
- A saved loading record cannot be removed from Edit roll. The screen does not show Remove for it, and the API rejects a save that would delete it. This keeps the roll in the recorded camera's history. The photographer can correct the recorded fields.
- In Edit roll, a saved loading record's camera is read-only for every status, including Loaded, Exposed and Developed. Show the camera name as text or a link, not a select, and do not show instructions for changing the camera. The API refuses any attempt to change the saved record's camera, even if the request also changes status. An unsaved loading record still needs a camera choice.
- Remove is offered only for a loading record newly added to the form and not yet saved, when the selected status is not Loaded. It clears that unsaved record and does not change camera history. To record that film was taken out of a camera, use Unload. Unload keeps the loading record and changes the roll to Exposed.
- Setting the status directly never creates or closes steps by itself, except for the open session:
  - Setting the status to Loaded needs one open session, so the screen asks for its camera and loaded date.
  - Setting a Loaded roll to any other status closes its open session, with the unloaded date the photographer gives, or today.
- Every save still checks the camera rules, the film stock rules and the date rules.
- Label the status control as a correction to an existing record. Explain that changing it does not perform the usual action or fill in its information, except for the loading-record rules above. Use the roll's action menu to record an actual Unload, Send to lab or Mark developed event.

### Recording a past roll

When adding rolls, the photographer chooses the starting status. A roll that is already Exposed, Sent to lab, Developed or Discarded shows the shooting and processing fields for that status, all optional, and can record one past session with any of the owner's cameras, including a previously owned one. No intermediate step is needed.

A roll added as Loaded asks for its camera and loaded date, and opens a session.

## Screens

The sidebar's **Film** group has **Rolls**, **Stocks**, **Labs** and **Scanners**. Stocks, Labs and Scanners are defined in their own specs.

### Rolls

Every roll, in any status. It follows the gear list frame: the header row “Film rolls” with **Add rolls**, search on its own row, the results line with Clear, then one frame.

- **Status** tabs, with counts: Available, Loaded, Exposed, Sent to lab, Developed, Discarded, and All. Available starts selected and holds In stock rolls, with the status shown on each row.
- Filters sit in a **Filters** pane beside the tabs, which opens by default when a filter is active and shows how many are. Each control has its label above it: View (on Available only, see below), Film stock, Format, Film type, Digitized (yes or no), Expiry status, and Expiry before a chosen month. Sort sits in the same pane: added date (newest first, the default), title, expiry, or status date (the date of the latest action).
- Search matches the roll's short ID, the stock's brand, name and manufacturer, the lab negative code, the name of any lab it names, and the recorded camera title.
- Columns: Roll (title, with the short ID when needed), Status, Expiry with “Expired” or “Expires soon” beside it, and Camera (the recorded camera).
- A roll whose stock is archived shows “Stock archived” beside its title, and on its details beside the stock's title.
- The row menu offers the actions that its status allows, then Edit, then Delete.
- The list keeps its search, tab, view, filters and order in the query string, as the gear lists do.

**Views of the Available tab.** The tab shows film that can be used, **By roll** (selected first) or **By stock**, chosen with the **View** control in the Filters pane. The other tabs list rolls only.

- By stock has one row for each film stock and format that has available rolls, such as “Kodak Portra 400 · 120”, ordered by title.
- Columns: Stock and format, In stock count, Expired count, and Earliest expiry.
- Counts include every available roll of the row, whatever the search and filters. A row shows when at least one of its rolls matches them.
- A row whose stock is archived shows “Stock archived” beside the stock.
- Selecting a row switches to By roll, filtered to that stock and format.
- By roll is the list described above.
- With nothing available, both views say “No film in stock. Add rolls to see them here.” with **Add rolls**.

### Add rolls

1. Select **Add rolls**, from Rolls or a film stock's details, which chooses the stock.
2. Choose the film stock. The list offers the usable stocks, personal ones marked “Mine”. If the film is missing, **Add film stock** opens the personal stock form and returns with the new stock chosen.
3. Check the format and exposure capacity.
4. Choose the status. It starts at In stock. Other statuses show their fields, as in “Recording a past roll”.
5. Fill in any fields under **How you got it**.
6. Enter the **Quantity**, from 1 to 100. It starts at 1. For sheet film, each roll is one box.
7. Select **Add rolls**. All the rolls are saved in one request, each as its own record with the same values, and the Rolls list opens with “5 rolls of Kodak Portra 400 · 120 added.”

- After the add succeeds, show each created roll's short ID and a way to open that roll, including when several rolls were created. In By roll, always show the short ID and allow search by it so the photographer can match a physical roll to its record.
- Format choices depend on the selected stock. When it lists more than one format, offer only those formats. When it lists one, select and display it without requiring another choice. When it lists none, offer the formats in its still or motion-picture family.
- When the photographer changes stock before saving, keep the current format only if the new stock permits it. Otherwise clear it, or select the new stock's only format. Keep an entered exposure capacity and any shooting ISO the photographer edited or cleared. An untouched shooting ISO follows the new stock's recommendation. Do not silently replace user-entered values.
- Exposure capacity is an optional number input, not a fixed list. For still 35mm, offer 12, 24, 27 and 36 as quick choices that fill the input; the photographer can enter another number. For 120, leave it empty and explain that the number of exposures depends on the camera or film back. For sheet film, the number is the sheets in the box.
- The form shows only the fields of the chosen status: Identification and How you got it always; shooting from Loaded on; processing from Sent to lab on; one scan from Developed on.
- Quantity above 1 is not offered with the status Loaded, because a camera holds one roll.
- Before the first save, changing the development process updates shooting ISO from the matching recommendation only while the photographer has not edited the ISO. Without a match, it falls back to the numeric Box ISO value or range midpoint. Once the photographer edits or clears shooting ISO, changing the process leaves that value unchanged. Show the current value in the input.
- Changing the process after the roll is saved never changes its shooting ISO. A photographer can edit either value independently.

### Roll details and Edit roll

- Selecting a roll opens its details: the title, status, expiry status, and its sections, Identification, How you got it, Shooting with the loading record, and Processing. Sections with nothing recorded are left out, except Shooting and Processing once the roll has reached them.
- The header row offers the actions the status allows, then **Edit**.
- The stock's title links to the stock's details, and the recorded camera links to the camera's Edit screen.
- Edit roll is a full screen with the same header row, Save behavior, unsaved-changes prompt, conflict handling and recovery as the gear Edit screens. It shows every section, so that any value can be corrected.
- When the photographer changes stock on Edit roll, keep the recorded exposure capacity and shooting ISO. Keep the recorded format if the new stock permits it; otherwise ask the photographer to choose a valid format before saving, selecting it automatically only when there is one choice. Show the resulting format before saving.
- In Edit roll, **Add scan** opens scan fields within the form. Adding, editing or removing a scan changes the draft only. **Save changes** saves the roll and its scan changes together. Cancel or leaving without saving discards the draft after the usual unsaved-changes prompt. A confirmed scan removal is still a draft change until Save changes succeeds.

### Camera screens (gear)

- The camera's Edit screen shows a **Film** area with the loaded roll, if any: its title, loaded date and shooting ISO, a link to the roll, and **Unload**.
- Below it, the camera's past sessions are listed, newest first, each with the roll's title, dates and a link to the roll.
- The camera list shows “Loaded” beside a camera with an open session.
- As the gear spec requires once rolls exist, a loaded camera cannot be deleted or marked as no longer owned (409 CAMERA_LOADED), and a camera with any session cannot be deleted (GEAR_HAS_HISTORY). The first session that names a camera sets its `everUsedOnRoll`.

### Deleting a roll

- Delete is in the row menu and below the Edit form. It is for a roll recorded by mistake, and asks for confirmation, naming the roll and saying that the deletion is permanent. To take a real roll out of use, Discard it instead.
- Deleting a roll removes its loading record from the camera's history. The camera's `everUsedOnRoll` stays set.

## Authorization

The API enforces every rule; the web app only decides what is shown.

- Every route needs a session. Every roll and session belongs to one account, and every query is scoped to the caller.
- Another account's roll or camera answers 404 NOT_FOUND, as a missing ID does. The admin role changes nothing.
- A roll write is refused with 400 INVALID_INPUT on `filmStockId` for a stock that is missing, another account's personal stock, or archived and not already the roll's stock.
- A roll write is refused with 400 INVALID_INPUT on `format` for a format the stock does not list, when it lists any. The check is skipped on an edit that changes neither stock nor format.
- A load, or any save that opens a session, is refused:
  - with 400 INVALID_INPUT on `cameraId` for a camera that is missing, another account's, incompatible, or previously owned;
  - with 409 CAMERA_IN_USE when the camera already has an open session.
- An edit that changes the camera of a saved loading record is refused with 400 INVALID_INPUT on `cameraId`, even if the edit also changes status.
- An action from a status that does not allow it answers 409 INVALID_STATUS, and changes nothing.
- Dates are checked as listed in the fields.

## API

All writes use a client-generated ID for creation and `expectedVersion` for updates, as the gear routes do, and follow “Unconfirmed writes” in the gear spec. Responses are `Cache-Control: no-store`.

| Method and path                               | Input                                                                                                                 | Success                                                                                           |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| GET /api/film-rolls                           | Session only                                                                                                          | 200 with all of the caller's rolls, each with its stock summary and loading record.               |
| GET /api/film-rolls/{id}                      | Session only                                                                                                          | 200 with one roll and its loading record.                                                         |
| POST /api/film-rolls                          | `ids` (1 to 100 UUIDs) and every writable field                                                                       | 201 with the saved rolls, in the order of `ids`. All are saved or none.                           |
| PUT /api/film-rolls/{id}                      | Every writable field, the loading record, and `expectedVersion`                                                       | 200 with the updated roll. Corrections use this route.                                            |
| POST /api/film-rolls/{id}/actions             | `action` (load, unload, sendToLab, markDeveloped, addScan, discard, returnToStock), its fields, and `expectedVersion` | 200 with the updated roll.                                                                        |
| DELETE /api/film-rolls/{id}?expectedVersion=… | Last displayed version                                                                                                | 200 with `{id}`.                                                                                  |
| GET /api/gear/cameras/{id}/sessions           | Session only                                                                                                          | 200 with the camera's sessions, open first, then newest first, each with its roll's ID and title. |

- Shapes, value lists and error codes are defined in `@roll-bound/contracts`, including the new codes CAMERA_IN_USE and INVALID_STATUS. Text, notes and price rules reuse the gear contract's.
- A repeated ID on a create answers 409 ID_IN_USE, as for gear. One used ID refuses the whole `POST`.
- A stale write answers 409 STALE_VERSION.
- The inventory counts are computed in the web app from `GET /api/film-rolls`, as the gear lists compute theirs.

## Persistence

- `film_rolls`: keyed by owner and ID, with every roll field, foreign keys to `film_stocks` and, for development, to `labs`, and `version`. Scans are rows of `film_roll_scans` ([Scanners](spec-scanners.md)).
- `film_roll_sessions`: keyed by owner and ID, with a foreign key to the roll and to the camera, the recorded camera title and format, the session fields, and its own ID.
- A unique constraint limits each roll to one loading record. A partial unique index limits each camera to one open loading record under concurrent requests; a losing request gets CAMERA_IN_USE.
- A write to a roll or its sessions runs in one transaction that also checks and sets the camera's state, in the lock order of the gear spec, so a camera deleted or marked no longer owned at the same time loses or wins as a whole.
- Every table has `created_at`, `updated_at` and `deleted_at`, as the other app tables do. Roll IDs are reserved like gear IDs.
- Discarded rolls are rows with that status. Nothing is removed when a roll is discarded.

## Design

This section is a recommendation for the plan, not a requirement.

### Reuse analysis

- **Existing patterns reviewed:** the gear list frame, query-string state, row actions and toasts; the gear Edit screens and their save, conflict and recovery rules; the ID reservations, `version`, purchase price and notes rules; the film stock spec's shared list frame extraction.
- **Chosen approach:** Reuse and extend.
  - The list frame that the film stock spec moves to `shared/` serves both Rolls views.
  - The lifecycle is one table of allowed actions per status in `@roll-bound/contracts`, read by the API to validate and by the web app to offer actions. No state machine library.
  - The `film-rolls` feature owns the roll screens. The camera's Film area is a component of the `film-rolls` feature that the camera Edit route places on the page, since features do not import each other.
  - The API `film-rolls` module calls a small gear method to check and set a camera's state, rather than reading gear tables directly.
- **Duplication risk:** Low.

## Acceptance criteria

| ID   | Action                                                                                                                               | Observable result                                                                                                       |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| FR1  | Add 5 rolls of a public stock and 2 of a personal stock.                                                                             | 7 separate rolls. By stock shows 5 and 2 under their stocks. Each can be edited and moved on its own.                   |
| FR2  | Add a roll with only stock and format.                                                                                               | It saves as In stock.                                                                                                   |
| FR3  | Add an expired roll and one expiring next month.                                                                                     | They show “Expired” and “Expires soon”, stay In stock, and are counted as available. The expired one can be loaded.     |
| FR4  | Load a 120 roll into a 35mm camera, into a camera that is loaded, into a previously owned camera, and into another account's camera. | Each is refused, with the reasons in Camera rules. Nothing changes.                                                     |
| FR5  | Load a roll into a free, compatible, owned camera.                                                                                   | The roll is Loaded. By stock no longer counts it. The camera's Edit screen and list show it.                            |
| FR6  | Two requests load two rolls into the same camera at the same time.                                                                   | One succeeds. The other gets CAMERA_IN_USE.                                                                             |
| FR7  | Unload a roll after shooting 10 frames.                                                                                              | It is Exposed, records 10 frames and appears in the camera history.                                                     |
| FR8  | Try to load an Exposed roll again.                                                                                                   | The action is refused. The existing loading record stays unchanged.                                                     |
| FR9  | Shoot a 400 stock at shooting ISO 800, then send it to a lab with push/pull 0 and another process.                                   | The roll keeps shooting ISO 800, push/pull 0 and its process. Nothing is pushed automatically.                          |
| FR10 | Send a roll to a lab, then mark it developed.                                                                                        | It is Sent to lab until marked developed, and is listed under each tab in turn. Lab, dates and cost are kept.           |
| FR11 | Discard a Loaded roll, then look for it.                                                                                             | Its session is closed. It is under Discarded with its history, and never counted as available.                          |
| FR12 | Add a past roll as Developed, with one session on a previously owned camera.                                                         | It saves with no intermediate statuses. The camera is labelled “Previously owned” on the roll.                          |
| FR13 | Correct a Developed roll's lab, a session's dates, and its status back to Exposed.                                                   | Each correction saves without an action. Session rules still apply.                                                     |
| FR14 | Rename a camera used in a session, and change the roll's stock's Box ISO and process.                                                | The session shows the recorded camera title. The roll's shooting ISO, process and push/pull do not change.              |
| FR15 | Archive a stock that rolls use.                                                                                                      | The rolls keep it, labelled “Stock archived”. It cannot be chosen for new rolls.                                        |
| FR17 | Another account, an administrator included, requests, edits, loads or deletes a roll it does not own.                                | 404 NOT_FOUND. Nothing changes.                                                                                         |
| FR18 | Try to delete or mark no longer owned a loaded camera, then delete a camera with past sessions.                                      | CAMERA_LOADED, then GEAR_HAS_HISTORY.                                                                                   |
| FR19 | Choose a stock and enter exposure capacity for 35mm, 120 and sheet film.                                                             | Format choices follow the stock. The input accepts a custom number; 35mm offers quick choices and 120 is not defaulted. |
| FR20 | Edit a Developed roll with a saved loading record, then try to remove that record.                                                   | Remove is not offered; a save that deletes the record is refused. The roll remains in the camera's history.             |
| FR21 | Mark an Exposed roll self-developed, then add a self-scan.                                                                           | The roll is Developed. The scan records Self and the chosen method separately; the scanner model is optional.           |
| FR22 | Enter a shooting ISO on Add rolls, then change the development process.                                                              | The entered ISO remains unchanged. An untouched default follows the chosen process recommendation.                      |
| FR23 | Add or remove a scan on Edit roll, then cancel; repeat and save.                                                                     | Cancel leaves saved scans unchanged. Save applies the scan changes with the roll.                                       |
| FR24 | Edit a roll with a saved loading record in Loaded, Exposed or Developed status, and try to assign another camera.                    | The camera is read-only in Edit. The API refuses reassignment, including when the status also changes.                  |

## Verification

- **API tests (Vitest):** FR4, FR6, FR17, FR18, FR20, FR24, every action from an allowed and a refused status, a 100-roll add that fails on one used ID and saves nothing, and correction rules for the open session.
- **Contract tests:** the action table, date order, shooting ISO, capacity, frames and push/pull bounds.
- **Web end-to-end (Playwright):** FR1 to FR3, FR5, FR7 to FR15, and FR19 to FR24.

## Out of scope

Lab accounts and integration, lab orders and batches, frame-level exposures, lenses on a past roll, which frames each lens took, adding a lens from the load form, negative archives, scan files and digital assets, galleries, expiry notifications, purchase suggestions, cost analytics, bulk film loading and respooling, reloading a roll after unloading, an audit log of changes, and more than one roll loaded in a camera with interchangeable backs.

Receipt tracking and its relationship to roll and scan costs are specified in [Lab Receipts](spec-lab-receipts.md).
