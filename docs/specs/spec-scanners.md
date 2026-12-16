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

The scanner catalog records a name and an optional description, like Mounts. The name identifies the model and can include its brand, such as “Noritsu HS-1800” or “Fujifilm Frontier SP-3000”.

| Field       | Required | Values and rules                                                                |
| ----------- | -------- | ------------------------------------------------------------------------------- |
| Name        | Yes      | Text, up to 200 characters. The name used to identify the scanner model.        |
| Description | No       | Rich text, with the same Tiptap field and 2,000-character limit as gear notes.  |
| Status      | Yes      | Active or archived. Starts at active. Set by Archive and Restore, not the form. |

A scanner's title is its name. Technical specification fields are outside this delivery.

## Archive and restore

- Archive takes a scanner out of discovery and out of the scanner choice for new labs and scans. Labs and scans that name it keep it, labelled “Archived”.
- No scanner is ever permanently deleted.
- Administrators archive and restore public scanners. A photographer archives and restores their own.
- **Personal scanner:** choose Archive from its row in Scanner List or from Edit Scanner. Save immediately without a confirmation dialog, then show an Undo action. Find it under the Archived tab and choose Restore from its row or Edit Scanner. Restore also saves immediately and offers Undo.
- **Catalog scanner:** an administrator chooses Archive from its row in Scanner List or from Edit Scanner. Open a confirmation dialog that names the scanner and shows the number of labs and scans that reference it across all accounts. Explain that those records keep the scanner. The dialog shows counts only, never account identities. Cancel closes the dialog without a change. Confirm saves the archive and offers Undo.
- **Restore catalog scanner:** choose Restore from its archived row or Edit Scanner. Save immediately without a confirmation dialog, then offer Undo. A successful restore makes the scanner available in discovery and new choices again.
- For either scope, report a refused or unconfirmed write using the same recovery behavior as the gear list actions. Do not show a success or Undo action until the change is confirmed.

## Scans of a roll

A **scan record** describes one time a roll's negatives were digitized. It can record the lab, the scanner model and the scan date. A **scanner** is the machine model, such as a Noritsu or Frontier model. The scan record does not contain image files. A roll can have several scan records, such as scans by different labs or at different times. Developing a roll never adds a scan, and adding a scan never changes the roll's status.

| Field   | Required | Values and rules                                                                      |
| ------- | -------- | ------------------------------------------------------------------------------------- |
| Method  | Yes      | Scanner, camera, other, or unknown. Starts at unknown.                                |
| Done by | No       | A lab, **Self**, or not recorded. The lab can differ from the development lab.        |
| Scanner | No       | Only when the method is Scanner: a scanner the photographer can use, or not recorded. |
| Date    | No       | A date, not in the future, and not before the roll's developed date.                  |
| Cost    | No       | Amount and currency, with the same rules as the purchase price.                       |
| Notes   | No       | Plain text, up to 1,000 characters, such as resolution or file format.                |

Per-scan cost is expected to be uncommon. Revisit it alongside receipt tracking in [Lab Receipts](spec-lab-receipts.md); it remains part of this specification for now.

Scan cost is for this scan only. If the photographer knows only a combined development and scanning price, leave the individual costs empty. Receipt tracking is a later feature.

### Choosing who scanned and which scanner was used

- **Done by** records who performed this scan. Choose a lab, **Self**, or leave it unrecorded. A lab scan can name the development lab or a different lab. Choosing a development lab does not automatically choose it for a scan.
- Choose **Scanner** as the method when a scanner was used. The optional **Scanner** field identifies the equipment model, such as a Noritsu or Frontier model. It does not select the lab or attach image files.
- When a lab is selected, list its known scanner models first under “At this lab”. List the other usable models under “Other scanners”. These choices are references, not proof of which machine performed the scan.
- If the lab has a default scanner, label it “Default at this lab” as a reference. Do not select it automatically; an archived default is not offered as a new scan choice.
- The photographer selects the scanner model only when it is known. Leave the field empty otherwise, including when the lab lists only one model. Choosing a model outside the lab's list is allowed without a warning.
- For a self-scan, select **Self** and, when known, the scanner model. For a camera scan, choose **Camera** as the method; no scanner model is selected. The camera used can go in the notes.
- In the scan form, changing Method away from Scanner hides the scanner choice but keeps the selected model in the unsaved draft. Changing back restores it. If saved with another method, no scanner model is submitted or saved for that scan. The form explains this before saving; an existing scan's model is not silently retained in the saved record.

### Scan rules

- A roll is **digitized** when it has at least one scan. The Rolls list can filter by Digitized: yes or no. The Scans section explains that it records scan history and does not store image files; its empty state says no scans have been recorded.
- A new scan never changes an earlier one. Any scan can be corrected or removed on the Edit roll screen; removing one asks for confirmation.
- A change to a scanner or a lab, or to a lab's scanner list, never changes a scan. A scan shows the current title of its scanner and lab.
- A scan can be added to a roll that is Sent to lab or Developed, with **Add scan** on the roll's details or in its row menu, and recorded on any status when correcting a roll. For Sent to lab, the form explains that adding a scan does not mark the roll developed. In Edit roll, scan changes are saved with the roll as described in [Film Rolls](spec-film-rolls.md).

## Discovering scanners (User Workspace)

The sidebar's **Film** group has **Rolls**, **Stocks**, **Labs** and **Scanners**.

Scanner management has exactly three screens: **Scanner List**, **Add Scanner** and **Edit Scanner**. There is no Scanner Details or Scanner Review screen.

### Scanner list

- The same list frame as the other lists: the header row “Scanners” with **Add scanner**, search, the results line with Clear, then the frame.
- **Source** tabs: All, Catalog, Mine and Archived, with counts, as film stocks have them. Personal scanners show a “Mine” badge.
- Search matches the name and description, ignoring case and extra spaces. Sort by name.
- Each row shows the name, a plain-text description excerpt when present, and source; personal scanners show “Mine”.
- Each personal scanner row offers Edit and Archive or Restore. The list does not link to a Scanner Details screen.
- All, Catalog and Mine show no archived scanners. Archived lists only the photographer's own archived personal scanners. Archived public scanners never appear here.
- The list keeps its search, Source, filters and order in the query string.

There is no Scanner Details screen. Lab-to-scanner links remain on lab records, and scan history remains on each roll. Manage a personal scanner from its list row.

### Personal scanner screens

**Add Scanner** and **Edit Scanner** are full screens with the same header row, Save behavior, unsaved-changes prompt, conflict handling and recovery as the gear screens. Their main actions are **Add scanner** and **Save changes**. Archive and Restore save immediately and offer Undo.

- Add scanner has one form with Name and optional Description. **Add scanner** validates and saves that form directly. Do not add a Scanner Review screen, review step or approval step.
- Edit Scanner shows Name, optional Description, and **Save changes**. Its header also shows **Archive** for an active scanner or **Restore** for an archived scanner, for both personal and catalog scanners. It has no editable Status field. The archive and restore flows are the same as on the corresponding list row.
- In Edit Scanner, save or discard a modified Name or Description before Archive or Restore. A pending or unconfirmed status change blocks edits and Save changes until resolved. The screen remains open after a status change; Undo is available after confirmation.
- When opened from the scanner list, a successful Add or Edit returns to that list. The gear screens' save and recovery behavior is reused, but their details-screen navigation is not.
- The scanner choice in a scan and in a lab's scanner list offers **Add scanner**. After a successful save, return to the originating form with the new scanner selected and keep the other unsaved values in that form. If the photographer cancels, return without changing the scanner choice or the other unsaved values.

## Catalog management (Admin Workspace)

The Admin Workspace sidebar has **Scanners**, after Labs.

- The list title is “Scanner catalog”. It shows only public scanners, with **Status** tabs: All, Active and Archived, and the same name and description search as the user list.
- **Add catalog scanner** opens the same form as a personal scanner, which says “Visible to every account.” above its fields.
- **Add catalog scanner** validates and saves directly from that form, with no review or approval step.
- The row menu has Edit, then Archive or Restore.
- Archive and Restore follow the catalog-scanner flow in “Archive and restore”.

## Labs and scanners

[Labs](spec-labs.md) defines a lab's scanner list. The scope rule:

| Lab      | Can list                                      |
| -------- | --------------------------------------------- |
| Public   | Public scanners only                          |
| Personal | Public scanners and the owner's personal ones |

A lab can list many scanners, and a scanner can be listed by many labs. Changing a scanner's fields never changes which labs list it.
Each lab may designate one listed scanner as its default. The default is optional and does not identify the scanner used for a particular scan; see [Labs](spec-labs.md).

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
- Scanner names need not be unique; search matches the name and description.
- `lab_scanners`: lab and scanner pairs.
- `film_roll_scans`: keyed by owner and ID, with a foreign key to the roll, nullable foreign keys to `labs` and `scanners`, a self-done flag, and the scan fields.
- Every table has `created_at`, `updated_at` and `deleted_at`. Scanners are never deleted.

## Design

This section is a recommendation for the plan, not a requirement.

- **Existing patterns reviewed:** the film stock, mount and lab catalogs; `mount_names`; a roll's related records.
- **Chosen approach:** Reuse. This is the fourth catalog with the same public and personal rules. Build it on the shared catalog parts that the labs spec asks to extract: the scope filter in the API, and the Source tabs, archive flow and admin catalog list in the web app. Scans are child rows written with their roll.
- **Duplication risk:** Low if the shared catalog parts exist first, High if not.

## Acceptance criteria

| ID   | Action                                                                                                | Observable result                                                                                                                               |
| ---- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| SC1  | An administrator adds a public scanner.                                                               | Every account finds it in Scanners and in the scanner choices on its next load.                                                                 |
| SC2  | A `user` calls each admin scanner route, through the proxy and straight at the API.                   | 403 FORBIDDEN. Nothing changes.                                                                                                                 |
| SC3  | Search by part of a scanner name or description.                                                      | Matching scanner models appear.                                                                                                                 |
| SC4  | A photographer adds a personal scanner from a scan's scanner choice, and saves the scan.              | The scan is saved with it. The scanner shows “Mine”.                                                                                            |
| SC5  | Another account requests that personal scanner, lists scanners, or saves a scan or a lab with its ID. | 404 for the scanner. It is not listed. The scan or lab is refused.                                                                              |
| SC6  | Two labs list the same scanner, and one lab lists two scanners.                                       | Each lab shows its list. There is no Scanner Details screen.                                                                                    |
| SC7  | A public lab is saved with a personal scanner.                                                        | Refused on `scannerIds`.                                                                                                                        |
| SC8  | Add a scan at a lab that lists one scanner.                                                           | No scanner is chosen until the photographer picks one. The lab's scanner is first, under “At this lab”.                                         |
| SC9  | Add a scan with the method Camera, and one with the method Unknown and no lab.                        | Both save without a scanner.                                                                                                                    |
| SC10 | Mark a roll developed without a scan.                                                                 | It is Developed and not digitized.                                                                                                              |
| SC11 | Add a lab scan, then a home scan with another scanner.                                                | The roll has two scans. The first is unchanged.                                                                                                 |
| SC12 | Change a scanner's name or description, archive it, and remove it from a lab's list.                  | Scans that name it keep it, labelled “Archived” once archived.                                                                                  |
| SC14 | A `user` opens the app.                                                                               | Nothing of scanner catalog management loads, as the workspaces spec requires.                                                                   |
| SC15 | Manage a scanner linked to labs and scans.                                                            | It is managed from the list, with no Scanner Details screen. The links remain on labs and rolls.                                                |
| SC16 | Add a scanner from the scanner list, a scan form, a lab form, and the admin catalog.                  | The form saves directly without a review step. From a scan or lab form, it returns with the scanner selected and the other draft values intact. |
| SC17 | Archive and restore a personal scanner; undo each change.                                             | Each action saves immediately without a dialog and offers Undo. Existing lab and scan references remain.                                        |
| SC18 | Archive a catalog scanner, cancel once, then confirm; restore it and use Undo.                        | The dialog shows only aggregate lab and scan counts. Cancel changes nothing; confirmed changes offer Undo.                                      |
| SC19 | Open Edit Scanner for an active scanner, then archive and restore it.                                 | The header offers Archive or Restore as appropriate. The screen stays open and applies the same confirmation and Undo rules as the list.        |
| SC20 | Add a scan at a lab with a default scanner, then leave the scanner unknown.                           | The default is labelled as a reference, and the scan saves without a scanner.                                                                   |

## Verification

- **API tests (Vitest):** SC2, SC5, SC7, scanner on a scan whose method is not Scanner, archived scanners on new scans, the counts only on admin routes.
- **Contract tests:** name and description limits, the scan method and its scanner.
- **Web end-to-end (Playwright):** SC1, SC3, SC4, SC6, SC8 to SC12, and SC15 to SC19.
- SC14 is checked with the workspaces resource isolation test.

## Out of scope

Owning or tracking physical scanners, maintenance and calibration, scanning software, detecting the scanner automatically, scan settings profiles, color profiles, camera scanning setups, image upload and storage, frame-level scans, digital asset management, image editing, scanner technical specifications, scanner comparisons and recommendations, catalog submissions and moderation, and a brand catalog.
