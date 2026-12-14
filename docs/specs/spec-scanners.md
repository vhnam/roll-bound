# Scanners

A **scanner** is a model of film digitizing equipment, such as a dedicated 35mm film scanner or a flatbed with a film holder. It is reference data: not a device anyone owns, and not a scan. Labs list the scanners they have ([Labs](spec-labs.md)), and a roll's scans can name the scanner used ([Film Rolls](spec-film-rolls.md)).

This specification defines the public scanner catalog, maintained in the Admin Workspace, personal scanners, and a roll's scans. It depends on [Workspaces and Roles](spec-workspaces.md).

The decisions behind this specification are recorded in [docs/decisions/scanners.md](../decisions/scanners.md).

**Desktop first.** As in the rest of the app, phone layouts are deferred.

## Scopes

| Scope    | Owner       | Who can see it          | Who can change it                      |
| -------- | ----------- | ----------------------- | -------------------------------------- |
| Public   | The system  | Every signed-in account | Administrators, in the Admin Workspace |
| Personal | One account | Its owner only          | Its owner, in the User Workspace       |

- Public and personal scanners have the same fields and validation, as film stocks, mounts and labs do.
- A personal scanner needs no approval, never becomes public, and does not mean the photographer owns one.

## Fields

Only brand and model are required, so old or rare equipment with unknown specifications can still be recorded.

| Field              | Required | Values and rules                                                                                                  |
| ------------------ | -------- | ----------------------------------------------------------------------------------------------------------------- |
| Brand              | Yes      | Text, up to 200 characters. Free text, as brands are elsewhere.                                                   |
| Model              | Yes      | Text, up to 200 characters.                                                                                       |
| Manufacturer       | No       | Text, up to 200 characters, when it differs from the brand.                                                       |
| Aliases            | No       | Up to 20 other model names, each up to 200 characters, such as a regional name. Search finds the scanner by them. |
| Scanner type       | No       | Dedicated film scanner, flatbed, drum, or other.                                                                  |
| Film formats       | No       | Any of 35mm, 120, 110, 127 and sheet film. An empty list means not recorded.                                      |
| Optical resolution | No       | Whole number of pixels per inch, from 100 to 24,000, as the manufacturer states it.                               |
| Bit depth          | No       | Whole number of bits, from 1 to 64, as the manufacturer states it, such as 48.                                    |
| Introduction year  | No       | A year from 1950 to the current year.                                                                             |
| Production status  | Yes      | In production, discontinued, or unknown. Starts at unknown.                                                       |
| Description        | No       | Rich text, the same Tiptap field and 2,000-character limit as gear notes.                                         |
| Reference website  | No       | An `https://` address, up to 500 characters.                                                                      |
| Product images     | No       | Deferred, as film stock images are, until image storage is chosen.                                                |
| Status             | Yes      | Active or archived. Starts at active. Set by Archive and Restore, not by the form.                                |

- A scanner's title is brand and model.
- These are the model's specifications. They never describe a scan: the resolution, bit depth, file format or settings of a scan belong to the scan's notes.
- Production status and status are independent. A discontinued scanner stays active and can be chosen, because labs still use them.

## Archive and restore

- Archive takes a scanner out of discovery and out of the scanner choice for new labs and scans. Labs and scans that name it keep it, labelled “Archived”.
- No scanner is ever permanently deleted.
- Administrators archive and restore public scanners. A photographer archives and restores their own.

## Scans of a roll

A **scan** records one time a roll was digitized. A roll can have none, one or several, such as a lab scan and a later home scan. Developing a roll never adds a scan, and adding a scan never changes the roll's status.

| Field   | Required | Values and rules                                                                      |
| ------- | -------- | ------------------------------------------------------------------------------------- |
| Method  | Yes      | Scanner, camera, other, or unknown. Starts at unknown.                                |
| Done by | No       | A lab, **Self**, or not recorded. The lab can differ from the development lab.        |
| Scanner | No       | Only when the method is Scanner: a scanner the photographer can use, or not recorded. |
| Date    | No       | A date, not in the future, and not before the roll's developed date.                  |
| Cost    | No       | Amount and currency, with the same rules as the purchase price.                       |
| Notes   | No       | Plain text, up to 1,000 characters, such as resolution or file format.                |

Per-scan cost is expected to be uncommon. Revisit it alongside receipt tracking in [Lab Receipts](spec-lab-receipts.md); it remains part of this specification for now.

- A roll is **digitized** when it has at least one scan. The Rolls list can filter by Digitized: yes or no.
- Camera scanning needs no scanner record and no camera: the method says it. The camera used can go in the notes.
- The scanner is always chosen by the photographer, never filled in from the lab, even when the lab lists one scanner.
- When a lab is chosen, the scanner choice lists that lab's known scanners first, under “At this lab”, then every other scanner the photographer can use, under “Other scanners”. Choosing one not at the lab saves without a warning, because labs change equipment.
- A new scan never changes an earlier one. Any scan can be corrected or removed on the Edit roll screen; removing one asks for confirmation.
- A change to a scanner or a lab, or to a lab's scanner list, never changes a scan. A scan shows the current title of its scanner and lab.
- A scan can be added to a roll that is Sent to lab or Developed, with **Add scan** on the roll's details or in its row menu, and recorded on any status when correcting a roll.

## Discovering scanners (User Workspace)

The sidebar's **Film** group has **Rolls**, **Stocks**, **Labs** and **Scanners**.

### Scanner list

- The same list frame as the other lists: the header row “Scanners” with **Add scanner**, search, the results line with Clear, then the frame.
- **Source** tabs: All, Catalog and Mine, with counts. Personal scanners show a “Mine” badge.
- Search matches brand, model, manufacturer and aliases. Filters: Scanner type, Film format (matching only scanners that list it) and Production status. Sort: title (the default), introduction year, or optical resolution.
- Columns: Scanner (title, with aliases below), Type, Formats, Optical resolution, Production status.
- Under Mine, **Show archived** also shows the photographer's archived personal scanners. Archived public scanners never appear here.
- The list keeps its search, Source, filters and order in the query string.

### Scanner details

- Every field that is set, the source, and “Not recorded” for type, formats, resolution and bit depth when unset.
- **Labs with this scanner**: the active labs the photographer can see that list it.
- **Your scans with this scanner**: the photographer's own rolls with a scan that names it, newest first, linking to the roll. Nobody else's are shown.
- Actions for a personal scanner: **Edit**, and **Archive** or **Restore**.

### Personal scanner screens

Add scanner and Edit scanner are full screens with the same header row, Save behavior, unsaved-changes prompt, conflict handling and recovery as the gear screens. Their main actions are **Add scanner** and **Save changes**. Archive and Restore save immediately and offer Undo. The scanner choice in a scan and in a lab's scanner list offers **Add scanner**, which returns with the new scanner chosen.

## Catalog management (Admin Workspace)

The Admin Workspace sidebar has **Scanners**, after Labs.

- The list title is “Scanner catalog”. It shows only public scanners, with **Status** tabs: All, Active and Archived, and the same search and filters.
- **Add catalog scanner** opens the same form as a personal scanner, which says “Visible to every account.” above its fields.
- The row menu has Edit, then Archive or Restore.
- The Archive confirmation says how many labs and scans name the scanner, across all accounts, as numbers only.

## Labs and scanners

[Labs](spec-labs.md) defines a lab's scanner list. The scope rule:

| Lab      | Can list                                      |
| -------- | --------------------------------------------- |
| Public   | Public scanners only                          |
| Personal | Public scanners and the owner's personal ones |

A lab can list many scanners, and a scanner can be listed by many labs. Changing a scanner's fields never changes which labs list it.

## Authorization

The API enforces every rule; the web app only decides what is shown.

- Every route needs a session.
- `/api/admin/scanners` routes need the `admin` role and read and write public scanners only.
- `/api/scanners` writes create and change personal scanners only. The scope and owner come from the session. Updating a public scanner's ID there answers 404 NOT_FOUND, as does another account's personal scanner.
- A scan is refused with 400 INVALID_INPUT on `scannerId` for a scanner that is missing, another account's personal scanner, or archived and not already the scan's scanner, or when the method is not Scanner. The same holds on `labId` for labs, as [Labs](spec-labs.md) defines.
- A lab's scanner list is refused with 400 INVALID_INPUT on `scannerIds` when it breaks the scope rule above.

## API

Writes use a client-generated ID for creation and `expectedVersion` for updates, and follow “Unconfirmed writes” in the gear spec.

| Method and path              | Who         | Input                                                | Success                                                                                                    |
| ---------------------------- | ----------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| GET /api/scanners            | Any account | Session only                                         | 200 with active public scanners and all of the caller's personal scanners, each with `scope` and `status`. |
| GET /api/scanners/{id}       | Any account | Session only                                         | 200 with a public scanner, archived included, or the caller's personal scanner.                            |
| POST /api/scanners           | Any account | ID and every writable field                          | 201 with the saved personal scanner.                                                                       |
| PUT /api/scanners/{id}       | Owner       | Every writable field, `status` and `expectedVersion` | 200 with the updated personal scanner. Archive and Restore are this route with a new `status`.             |
| GET /api/admin/scanners      | Admin       | Session only                                         | 200 with every public scanner, each with `labCount` and `scanCount`.                                       |
| POST /api/admin/scanners     | Admin       | ID and every writable field                          | 201 with the saved public scanner.                                                                         |
| PUT /api/admin/scanners/{id} | Admin       | Every writable field, `status` and `expectedVersion` | 200 with the updated public scanner.                                                                       |

- Scans are read and written with their roll, as [Film Rolls](spec-film-rolls.md) defines: `PUT /api/film-rolls/{id}` for corrections, and the `addScan` action.
- A lab's scanner list is written with the lab, on the lab routes.
- `labCount` and `scanCount` count across all accounts, deleted records excluded. Only administrators get them.
- Shapes, value lists and codes are in `@roll-bound/contracts`. A stale write answers 409 STALE_VERSION.

## Persistence

- `scanners`: one table for both scopes, `owner_id` null for public, with every scanner field and `version`.
- `scanner_names`: the normalized brand-and-model title and aliases, for search, as `mount_names` does for mounts. Unlike mounts, names need not be unique.
- `lab_scanners`: lab and scanner pairs.
- `film_roll_scans`: keyed by owner and ID, with a foreign key to the roll, nullable foreign keys to `labs` and `scanners`, a self-done flag, and the scan fields.
- Every table has `created_at`, `updated_at` and `deleted_at`. Scanners are never deleted.

## Design

This section is a recommendation for the plan, not a requirement.

- **Existing patterns reviewed:** the film stock, mount and lab catalogs; `mount_names`; the roll's loading sessions as a child list of a roll.
- **Chosen approach:** Reuse. This is the fourth catalog with the same public and personal rules. Build it on the shared catalog parts that the labs spec asks to extract: the scope filter in the API, and the Source tabs, archive flow and admin catalog list in the web app. Scans follow the loading sessions pattern: child rows written with their roll.
- **Duplication risk:** Low if the shared catalog parts exist first, High if not.

## Acceptance criteria

| ID   | Action                                                                                                | Observable result                                                                                       |
| ---- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| SC1  | An administrator adds a public scanner.                                                               | Every account finds it in Scanners and in the scanner choices on its next load.                         |
| SC2  | A `user` calls each admin scanner route, through the proxy and straight at the API.                   | 403 FORBIDDEN. Nothing changes.                                                                         |
| SC3  | Search by brand, by model, by an alias, and filter by 120.                                            | Each finds the scanner. The 120 filter shows only scanners that list 120.                               |
| SC4  | A photographer adds a personal scanner from a scan's scanner choice, and saves the scan.              | The scan is saved with it. The scanner shows “Mine”.                                                    |
| SC5  | Another account requests that personal scanner, lists scanners, or saves a scan or a lab with its ID. | 404 for the scanner. It is not listed. The scan or lab is refused.                                      |
| SC6  | Two labs list the same scanner, and one lab lists two scanners.                                       | Each lab shows its list. The scanner's details show both labs.                                          |
| SC7  | A public lab is saved with a personal scanner.                                                        | Refused on `scannerIds`.                                                                                |
| SC8  | Add a scan at a lab that lists one scanner.                                                           | No scanner is chosen until the photographer picks one. The lab's scanner is first, under “At this lab”. |
| SC9  | Add a scan with the method Camera, and one with the method Unknown and no lab.                        | Both save without a scanner.                                                                            |
| SC10 | Mark a roll developed without a scan.                                                                 | It is Developed and not digitized.                                                                      |
| SC11 | Add a lab scan, then a home scan with another scanner.                                                | The roll has two scans. The first is unchanged.                                                         |
| SC12 | Change a scanner's specifications, archive it, and remove it from a lab's list.                       | Scans that name it keep it, labelled “Archived” once archived.                                          |
| SC13 | A scanner is discontinued.                                                                            | It can still be chosen.                                                                                 |
| SC14 | A `user` opens the app.                                                                               | Nothing of scanner catalog management loads, as the workspaces spec requires.                           |

## Verification

- **API tests (Vitest):** SC2, SC5, SC7, scanner on a scan whose method is not Scanner, archived scanners on new scans, the counts only on admin routes.
- **Contract tests:** resolution, bit depth and year bounds, alias count, the scan method and its scanner.
- **Web end-to-end (Playwright):** SC1, SC3, SC4, SC6, SC8 to SC13.
- SC14 is checked with the workspaces resource isolation test.

## Out of scope

Owning or tracking physical scanners, maintenance and calibration, scanning software, detecting the scanner automatically, scan settings profiles, color profiles, camera scanning setups, image upload and storage, frame-level scans, digital asset management, image editing, scanner comparisons and recommendations, catalog submissions and moderation, and a brand catalog.
