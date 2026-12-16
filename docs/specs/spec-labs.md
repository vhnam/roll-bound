# Labs

A **lab** is a film development or scanning service, such as a city lab, one branch of a chain, or a technician who develops at home for others. It is reference data: it is not an order, and not a roll's processing history. Rolls refer to labs when their development or scanning is recorded ([Film Rolls](spec-film-rolls.md)).

This specification defines the public lab catalog, maintained in the Admin Workspace, personal labs, and each photographer's private favorite and notes for any lab. It depends on [Workspaces and Roles](spec-workspaces.md). The scanners a lab has come from [Scanners](spec-scanners.md).

The decisions behind this specification are recorded in [docs/decisions/labs.md](../decisions/labs.md).

**Desktop first.** As in the rest of the app, phone layouts are deferred.

## Scopes

| Scope    | Owner       | Who can see it          | Who can change it                      |
| -------- | ----------- | ----------------------- | -------------------------------------- |
| Public   | The system  | Every signed-in account | Administrators, in the Admin Workspace |
| Personal | One account | Its owner only          | Its owner, in the User Workspace       |

- Public and personal labs have the same fields and validation, as film stocks and mounts do.
- A personal lab needs no approval and never becomes public. It can stand for a local shop, a technician or an informal service.
- An administrator cannot see anyone's personal labs, favorites, notes or rolls.
- Each branch with its own services or equipment is its own lab, such as “Riverside Film Lab, Valencia”.

## Fields

Only the name is required. Every service field can be unknown.

### General

| Field            | Required | Values and rules                                                                   |
| ---------------- | -------- | ---------------------------------------------------------------------------------- |
| Name             | Yes      | Text, up to 200 characters.                                                        |
| Description      | No       | Rich text, the same Tiptap field and 2,000-character limit as gear notes.          |
| Address          | No       | Text, up to 500 characters.                                                        |
| City             | No       | Text, up to 200 characters: the city or area.                                      |
| Country          | No       | A country from the ISO 3166-1 list, shown by its English name.                     |
| Website          | No       | An `https://` address, up to 500 characters.                                       |
| Email            | No       | An email address.                                                                  |
| Phone            | No       | Text, up to 50 characters, kept as typed.                                          |
| Social links     | No       | Up to 5 `https://` addresses.                                                      |
| Operating status | Yes      | Open, temporarily closed, permanently closed, or unknown. Starts at unknown.       |
| Logo or image    | No       | Deferred, as film stock images are, until image storage is chosen.                 |
| Status           | Yes      | Active or archived. Starts at active. Set by Archive and Restore, not by the form. |

### Services

| Field               | Values and rules                                                                             |
| ------------------- | -------------------------------------------------------------------------------------------- |
| Film formats        | Not recorded, or a list of confirmed formats: 35mm, 120, 110, 127 and sheet film.            |
| Development         | Not recorded, or a list of confirmed processes: C-41, E-6, ECN-2, black-and-white and other. |
| Push/pull           | Yes, no, or unknown. Starts at unknown.                                                      |
| Scanning            | Yes, no, or unknown. Starts at unknown.                                                      |
| Scanners            | The known scanner models. See “Scanners”.                                                    |
| Default scanner     | Optional. One model from the lab's known scanner list.                                       |
| Additional services | Text, up to 500 characters, such as “Prints, slide mounting”.                                |
| Service notes       | Plain text, up to 1,000 characters.                                                          |

- A confirmed list says what is known to be offered. A value missing from it is “not confirmed”, never “not offered”. Not recorded means nothing is known.
- The details screen shows each service as confirmed, “No”, or “Not recorded”, never as a blank that reads like “No”.
- Operating status and status are independent. A permanently closed lab stays active until archived, and can still be chosen when recording a past roll, labelled “Permanently closed”.

## Scanners

- A lab has a list of known scanner models from the scanner catalog, public or the lab owner's personal ones. A personal lab can list the owner's personal scanners; a public lab lists only public scanners.
- A model can belong to many labs, and a lab can offer scanning with no known model.
- A lab can identify one listed model as its default scanner, or leave the default unknown. A single listed model is not automatically the default.
- Add or remove models and set or clear the default in the lab form. Removing the default model also clears the default. The API rejects a default that is not in the submitted scanner list.
- An archived scanner already on a lab remains listed and may remain its default, labelled “Archived”. It cannot be newly added or newly set as the default until restored.
- The list says what equipment the lab has. It never records which scanner scanned a roll: a scan names its own scanner.
- The default describes the lab's usual equipment, not a particular scan. It never automatically sets a scan's scanner.
- Scanners and the scope rule are defined in [Scanners](spec-scanners.md).

## Favorites and private notes

Every photographer can keep their own favorite mark and notes on any lab they can see, public or personal.

| Field         | Values and rules                                                          |
| ------------- | ------------------------------------------------------------------------- |
| Favorite      | On or off. Starts off. Saves at once from the star, as gear favorites do. |
| Private notes | Rich text, the same Tiptap field and limit as gear notes.                 |

- They belong to the photographer, not to the lab. Nobody else sees them, an administrator included, and changing them never changes the lab.
- Private notes are on the lab's details screen, in their own area labelled “Your notes, only you can see them”, saved with their own Save.
- Archiving a lab keeps them. They show again if it is restored.

## Archive and restore

- Archive takes a lab out of discovery and out of the lab choice for new records. Rolls that have it keep it and show it with “Archived”.
- A roll with an archived lab keeps it on edit. After the photographer changes it, it cannot be chosen again.
- No lab is ever permanently deleted.
- Administrators archive and restore public labs. A photographer archives and restores their own.

## Discovering labs (User Workspace)

The sidebar's **Film** group has **Rolls**, **Stocks**, **Labs** and **Scanners**.

### Lab list

- The same list frame as the other lists: the header row “Labs” with **Add lab**, search, the results line with Clear, then the frame.
- **Source** tabs: All, Catalog, Mine and Archived, with counts, as film stocks have them. Personal labs show a “Mine” badge.
- Search matches the name, city and country.
- Filters: Country, Film format, Development process, Push/pull, Scanning, Scanner model, Operating status, and **Favorites only**. A service filter matches only labs where the value is confirmed; the filter label says so, such as “Confirmed: E-6”.
- Sort: name (the default), city, or favorites first.
- Columns: star, Lab (name, with city and country below it), Development, Scanning, Operating status, and Your rolls (the number of the photographer's rolls that name the lab).
- All, Catalog and Mine show no archived labs. Archived lists only the photographer's own archived personal labs, each with **Restore**, as film stocks do. Archived public labs never appear here.
- The list keeps its search, Source, filters and order in the query string.

### Lab details

- Every general and service field, the source, and the star.
- **Your notes**, private.
- **Your rolls at this lab**: the photographer's own rolls that name it for development or scanning, newest first, each with its status and the role of the lab (“Developed”, “Scanned”, or both), linking to the roll. Nobody else's rolls are counted or shown.
- Actions for a personal lab: **Edit**, and **Archive** or **Restore**.

### Personal lab screens

Add lab and Edit lab are full screens with the same header row, Save behavior, unsaved-changes prompt, conflict handling and recovery as the gear screens. Their main actions are **Add lab** and **Save changes**. Archive and Restore save immediately and offer Undo.

## Catalog management (Admin Workspace)

The Admin Workspace sidebar has **Labs**, after Film stocks.

- The list title is “Lab catalog”. It shows only public labs, with **Status** tabs: All, Active and Archived, and the same search and filters, without Favorites only.
- **Add catalog lab** opens the same form as a personal lab, which says “Visible to every account.” above its fields. Private notes and favorites never appear in the Admin Workspace.
- The row menu has Edit, then Archive or Restore.
- The Archive confirmation says how many rolls name the lab, across all accounts, as a number only.

## Using labs on a roll

These rules change [Film Rolls](spec-film-rolls.md), which now says the same.

- A roll records development and scanning separately. Its development is done by a lab, **Self-developed**, or not recorded. Each of its scans is done by a lab, **Self**, or not recorded ([Scanners](spec-scanners.md)).
- Self-done steps need no lab record. Development and each scan can name different labs, or the same one.
- The lab choice lists active labs the photographer can use: favorites first, then public labs by name, then personal ones marked “Mine”, with **Add lab**, which opens Add lab and returns with it chosen. Permanently closed labs are listed, labelled, for past records.
- When a lab is chosen for development, the processing form shows its confirmed services beside the process and push/pull fields, as a reference only: “Confirmed here: C-41, E-6. Push/pull: yes.” Choosing a process the lab has not confirmed shows “Not confirmed at this lab”, and still saves.
- Changing a lab's services, operating status or name never changes what a roll recorded: its process, push/pull, notes or dates. The roll shows the lab's current name.

## Authorization

The API enforces every rule; the web app only decides what is shown.

- Every route needs a session.
- `/api/admin/labs` routes need the `admin` role and read and write public labs only. They never return favorites, private notes or roll links.
- `/api/labs` writes create and change personal labs only. The scope and owner come from the session. Updating a public lab's ID there answers 404 NOT_FOUND, as does another account's personal lab.
- Favorites and notes are read and written only for the caller, keyed by the caller's account and the lab.
- A roll write is refused with 400 INVALID_INPUT on `developmentLabId`, or a scan's `labId`, for a lab that is missing, another account's personal lab, or archived and not already the roll's lab.
- A lab's scanner list accepts only public scanners on a public lab, and public or the owner's personal scanners on a personal lab.
- A lab's default scanner, when supplied, must be in its scanner list and follow the same scope and archive rules.

## API

Writes use a client-generated ID for creation and `expectedVersion` for updates, and follow “Unconfirmed writes” in the gear spec.

| Method and path               | Who         | Input                                                                 | Success                                                                                                                      |
| ----------------------------- | ----------- | --------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| GET /api/labs                 | Any account | Session only                                                          | 200 with active public labs and all of the caller's personal labs, each with `scope`, `status`, and the caller's `favorite`. |
| GET /api/labs/{id}            | Any account | Session only                                                          | 200 with a public lab, archived included, or the caller's personal lab, with the caller's `favorite` and `notes`.            |
| POST /api/labs                | Any account | ID and every writable field                                           | 201 with the saved personal lab.                                                                                             |
| PUT /api/labs/{id}            | Owner       | Every writable field, `status` and `expectedVersion`                  | 200 with the updated personal lab. Archive and Restore are this route with a new `status`.                                   |
| PUT /api/labs/{id}/preference | Any account | `favorite`, `notes` and `expectedVersion` (absent for the first save) | 200 with the caller's saved favorite and notes. Allowed for any lab the caller can see.                                      |
| GET /api/admin/labs           | Admin       | Session only                                                          | 200 with every public lab, each with `rollCount`.                                                                            |
| POST /api/admin/labs          | Admin       | ID and every writable field                                           | 201 with the saved public lab.                                                                                               |
| PUT /api/admin/labs/{id}      | Admin       | Every writable field, `status` and `expectedVersion`                  | 200 with the updated public lab.                                                                                             |

- The preference PUT keeps the saved value of `favorite` or `notes` when it is left out, so the list's star saves without the notes. The caller's lab routes carry `preferenceVersion`, null before the first save, which is the next save's `expectedVersion`. Lab writes answer without the preference.
- `rollCount` counts rolls of every account that name the lab for development or scanning, deleted rolls excluded. Only administrators get it.
- The per-lab roll counts and lists for a photographer come from their own `GET /api/film-rolls`.
- Shapes, value lists and codes are in `@roll-bound/contracts`. The process values are shared with film stocks and rolls. A stale write answers 409 STALE_VERSION.

## Persistence

- `labs`: one table for both scopes, `owner_id` null for public, with every lab field and `version`.
- `lab_scanners`: lab and scanner pairs ([Scanners](spec-scanners.md)).
- Store an optional default scanner reference for each lab; it must reference one of that lab's scanner pairs.
- `lab_preferences`: keyed by owner and lab, with `favorite`, `notes` and `version`. A row exists only once the photographer saves something.
- `film_rolls` gains a nullable `development_lab_id` with a foreign key to `labs`, and a self-developed flag. Scans name their lab in `film_roll_scans`.
- Every table has `created_at`, `updated_at` and `deleted_at`. Labs are never deleted.

## Design

This section is a recommendation for the plan, not a requirement.

- **Existing patterns reviewed:** the film stock and mount scope rules, Source tabs and admin catalogs; the gear favorite star; the shared list frame; the film roll processing fields.
- **Chosen approach:** Reuse the catalog pattern of film stocks and mounts. Favorites and notes are a separate preference record, so the lab row stays shared and the private data never sits on it. The `labs` feature owns the lab screens and the lab choice; the roll screens place the lab choice through the route, since features do not import each other.
- **Duplication risk:** Medium. With film stocks, mounts and labs, three catalogs now repeat the same public and personal rules. Extract the shared parts, the scope filter in the API repositories and the Source tabs and archive flow in the web app, when the third one is built, rather than writing them a third time.

## Acceptance criteria

| ID   | Action                                                                                                    | Observable result                                                                                                                      |
| ---- | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| LB1  | An administrator adds a public lab.                                                                       | Every account finds it in Labs and in the lab choice on its next load.                                                                 |
| LB2  | A `user` calls each admin lab route, through the proxy and straight at the API.                           | 403 FORBIDDEN. Nothing changes.                                                                                                        |
| LB3  | Search “valencia”, and filter by Confirmed E-6 and Scanning yes.                                          | Only labs in Valencia, then only labs with E-6 confirmed and scanning yes. A lab with development not recorded is not counted as “no”. |
| LB4  | A photographer adds a personal lab from the lab choice while sending a roll, and saves.                   | The roll is saved with it. The lab shows “Mine”.                                                                                       |
| LB5  | Another account requests that personal lab, lists labs, or saves a roll with its ID.                      | 404 for the lab. It is not listed. The roll is refused on the lab field.                                                               |
| LB6  | A photographer stars a public lab and writes private notes. An administrator and another account open it. | Only the photographer sees the star and notes. The lab's own fields are unchanged.                                                     |
| LB7  | A roll is developed at one lab and scanned at another.                                                    | The roll shows both. Each lab's details list it with its role.                                                                         |
| LB8  | A roll is recorded as Self-developed, with a scan done by Self.                                           | It saves without any lab.                                                                                                              |
| LB9  | A lab's services and name change after a roll names it.                                                   | The roll keeps its process, push/pull and notes, and shows the new name.                                                               |
| LB10 | An administrator archives a lab that rolls name, then restores it.                                        | The rolls keep it, labelled “Archived”. It cannot be chosen for other rolls until restored. Private notes return with it.              |
| LB11 | A lab is marked permanently closed.                                                                       | It stays listed with that label and can be chosen when recording a past roll.                                                          |
| LB12 | A lab lists two scanner models, and one of them is listed by another lab.                                 | Both labs show it. Filtering by that model finds both.                                                                                 |
| LB13 | A `user` opens the app.                                                                                   | Nothing of lab catalog management loads, as the workspaces spec requires.                                                              |
| LB14 | Save a lab with multiple scanners and one default, then clear the default or remove that scanner.         | The default is optional; removing its scanner clears it. A default outside the list is refused.                                        |
| LB15 | Record a scan at a lab with a default scanner, without knowing the scanner used.                          | The default is shown as a reference. The scan saves with no scanner selected.                                                          |
| LB16 | Archive a lab's default scanner, then edit the lab.                                                       | The existing scanner and default remain labelled “Archived”; it cannot be newly selected as a default until restored.                  |

## Verification

- **API tests (Vitest):** LB2, LB5, LB6 (no preference data on admin routes or for other accounts), LB14, LB16, archived labs on roll writes, scanner scope rules, `rollCount` only on admin routes.
- **Contract tests:** service values, `https://` and email formats, social link count.
- **Web end-to-end (Playwright):** LB1, LB3, LB4, LB6 to LB12, and LB14 to LB16.
- LB13 is checked with the workspaces resource isolation test.

## Out of scope

Lab accounts, verification and ownership claims, booking and payment, orders and shipments, batch orders, prices and quotes, ratings and reviews, catalog submissions and moderation, maps and distances, syncing with external directories, and scan settings and files.
