# Mounts

A **mount** is a lens attachment system, such as Leica M or Nikon F. Cameras and lenses refer to it. It belongs to no camera, lens, brand or owner, and several brands can make gear for the same mount.

The mount list is fixed for photographers. Administrators maintain it in the Admin Workspace, and photographers only choose from it when they add or edit a camera or lens. This specification defines that list and its management. It changes how [Gears Management](spec-gears-management.md) chooses and matches mounts; “Changes to gear” lists those changes, and the gear spec already includes them. It depends on [Workspaces and Roles](spec-workspaces.md).

The decisions behind this specification are recorded in [docs/decisions/mounts.md](../decisions/mounts.md).

**Desktop first.** As in the rest of the app, phone layouts are deferred.

## Who can do what

| Role    | Can do                                                          |
| ------- | --------------------------------------------------------------- |
| `user`  | Get the mount list, and choose a mount on a camera or lens form |
| `admin` | Everything a `user` can, and create, read, update and delete    |

- There are no personal mounts. A photographer cannot add, change or delete a mount, and has no Mounts screen. A mount that is not in the list is recorded as **Unknown mount**, and the photographer can ask an administrator to add it.
- The 22 mounts seeded by the gear delivery are the first mounts in the list.

## Fields

| Field       | Required | Values and rules                                                          |
| ----------- | -------- | ------------------------------------------------------------------------- |
| Name        | Yes      | Text, up to 200 characters, such as “Leica M”.                            |
| Description | No       | Rich text, the same Tiptap field and 2,000-character limit as gear notes. |

- A name is compared after trimming, collapsing spaces and ignoring case. Each name belongs to one mount only.
- Renaming a mount changes it everywhere. Gear shows the new name. A recorded roll keeps the name it was recorded with ([Gears Management](spec-gears-management.md), AC27).
- Mount information never depends on film format or on any maker.

## Unknown mount

Gear whose mount is not known records **Unknown mount**: no mount record, as “Other” was before. Saved gear with Other now shows Unknown mount.

## Matching gear by mount

- A lens and a camera have the **same mount** when they refer to the same mount record. Unknown mount never matches anything.
- The app always says “Same mount”, never “Compatible”. Wherever matching is shown, such as the roll lens choice, it adds once: “The same mount usually fits, but autofocus, metering, aperture control and rangefinder coupling can still differ.”
- The app never treats two mounts as matching because of a similar name, a shared maker or a similar flange distance.

## Choosing a mount (User Workspace)

The mount choice on the camera and lens forms, defined in [Gears Management](spec-gears-management.md) (AC10), lists the mounts by name, each with its description as a plain-text excerpt, then **Unknown mount**. It has no Add action. The camera and lens lists keep their **Mount** filter.

- A **plain-text excerpt** is the first line of the description without formatting, cut at about 80 characters with “…”. The picker and the admin table use it.
- Under Unknown mount, the list says once: “Not listed? Choose Unknown mount. Your administrator can add it.” There is no request flow.
- Typing searches names and descriptions. A name match ranks above a description match, so “M” finds Leica M before any mount that only mentions M.
- If an administrator deletes a mount while a form with it is open, the server refuses the save on `mountId`. The form marks the mount field with “This mount was removed. Choose another.”, keeps the draft, and reloads the list.

## Mount management (Admin Workspace)

The Admin Workspace sidebar has **Mounts**, after Film stocks.

- **Mount list:** the header row “Mounts” with **Add mount**, a search field, then the frame with a table: Name, Description (the plain-text excerpt), **Used by** (the number of cameras and lenses with the mount, across all accounts) and the row menu. Search matches the name and description, runs on Enter or **Search**, and keeps the query in the address like the gear lists. The list is ordered by name.
- **Add mount** and **Edit mount** are full screens with the same header row, Save behavior, unsaved-changes prompt, conflict handling and recovery as the gear screens. Their main actions are **Add mount** and **Save changes**. The form has the two fields above. Delete is in its own area below the form on Edit. After a save, the message beside Save names the mount: “Added Leica M.” or “Saved Leica M.”
- **Delete** opens a dialog that names the mount.
  - An unused mount: the dialog says the deletion cannot be undone and offers **Delete** and **Cancel**. After Delete, the app returns to the list, says “Deleted Leica M.”, and moves focus to the list heading. No Undo is offered.
  - A mount that is in use: the dialog says “Used by 120 cameras and lenses, so it cannot be deleted.” as a number only, and offers only **Close**. Nothing changes.
  - If the count was 0 when the list loaded but the server refuses with MOUNT_IN_USE, the dialog turns into the in-use dialog with the new number, and the mount stays.
- Changes reach every account the next time its mount list loads.

## Changes to gear

These change [Gears Management](spec-gears-management.md), which now says the same.

| Before                                                                | Now                                                                                                                  |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| The mount choice lists the shared system list, then Other.            | It lists the mounts by name, then **Unknown mount**. There is no Add a mount.                                        |
| A camera's mount choice is limited to its film format.                | One list for cameras and lenses. A mount has no format, so nothing is ordered or hidden by the camera's film format. |
| The server refuses a mount whose formats do not include the camera's. | No format check.                                                                                                     |
| Other: no mount.                                                      | Unknown mount: no mount, labelled “Unknown mount” in lists and forms.                                                |
| Cameras filter by format.                                             | Cameras also filter by mount, as lenses do.                                                                          |
| Mount management is a follow-up for a SuperAdmin.                     | This specification, for the `admin` role.                                                                            |

## Authorization

The API enforces every rule; the web app only decides what is shown.

- Every route needs a session.
- `GET /api/mounts` is open to any account and is read only. `/api/mounts` has no write route.
- `/api/admin/mounts` routes need the `admin` role.
- A gear write is refused with 400 INVALID_INPUT on `mountId` for a mount that does not exist.

## API

Writes use a client-generated ID for creation and `expectedVersion` for updates, and follow “Unconfirmed writes” in the gear spec.

| Method and path               | Who         | Input                                       | Success                                                                                  |
| ----------------------------- | ----------- | ------------------------------------------- | ---------------------------------------------------------------------------------------- |
| GET /api/mounts               | Any account | Session only                                | 200 with every mount, each with `id`, `name` and `description`, ordered by name then ID. |
| GET /api/admin/mounts         | Admin       | Session only                                | 200 with every mount, each with `gearCount`.                                             |
| GET /api/admin/mounts/{id}    | Admin       | Session only                                | 200 with one mount, including `gearCount` and `version`.                                 |
| POST /api/admin/mounts        | Admin       | ID, `name` and `description`                | 201 with the saved mount.                                                                |
| PUT /api/admin/mounts/{id}    | Admin       | `name`, `description` and `expectedVersion` | 200 with the updated mount.                                                              |
| DELETE /api/admin/mounts/{id} | Admin       | `expectedVersion` as a query parameter      | 200 with `{id}`. 409 MOUNT_IN_USE if any camera or lens has it.                          |

- A name in use answers 409 MOUNT_NAME_IN_USE, naming the field. A stale write answers 409 STALE_VERSION. A deleted or unknown ID answers 404 NOT_FOUND.
- `gearCount` counts cameras and lenses of every account, deleted ones excluded. Only administrators get it, and it is a number only.
- The web proxy lists the admin mount routes in its allowlist.
- Shapes, value lists and codes are in `@roll-bound/contracts`. The mount formats and mount statuses are removed from it. MOUNT_NAME_IN_USE and MOUNT_IN_USE are added.

## Persistence

- `mounts` keeps `id`, `name`, `description`, the version and the timestamps, with `deleted_at` for deletion. Its other columns, such as formats, status and the position, are removed.
- `mount_names` is removed. A unique index on the normalized name, `WHERE deleted_at IS NULL`, replaces it.
- A migration keeps the seeded mounts' IDs, names and descriptions. It drops their aliases and formats, and the catalog order: the list is ordered by name.
- Gear rows keep their nullable `mount_id`: null means Unknown mount. A mount is deleted only while no camera or lens, deleted ones excluded, has it.

## Design

This section is a recommendation for the plan, not a requirement.

- **Existing patterns reviewed:** the mounts module and its read route, the film stock spec's admin catalog, the shared list frame, the gear mount picker, the admin guard from [Workspaces and Roles](spec-workspaces.md).
- **Chosen approach:** Extend the existing mounts module. One `mounts` service serves the read controller and the admin controller, which differ only in guard and writes. The web `features/gear/mounts` feature keeps the picker and gains the admin list, form and delete dialog, in the same folders as the other gear features (`components/`, `hooks/`, `queries/`, `schema/`, `lib/`, `constants/`). The admin routes import them from there.
- **Duplication risk:** Low. Mounts and film stocks are both admin-maintained lists, but they share no fields.

## Acceptance criteria

| ID   | Action                                                                                | Observable result                                                                                             |
| ---- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| MT1  | An administrator adds a mount with a name and a description.                          | Every account finds it in the mount choice on its next load.                                                  |
| MT2  | A `user` calls each admin mount route, through the proxy and straight at the API.     | 403 FORBIDDEN. Nothing changes. A `user` also has no write route on `/api/mounts`.                            |
| MT3  | An administrator saves a mount with a missing name, or a name that is already in use. | The form names the field and writes nothing. The server answers 400 INVALID_INPUT or 409 MOUNT_NAME_IN_USE.   |
| MT4  | An administrator renames a mount that gear uses.                                      | Gear shows the new name. A recorded roll keeps the old name.                                                  |
| MT5  | An administrator deletes a mount that no gear uses, after confirming.                 | It is gone from every list. Cancel changes nothing.                                                           |
| MT6  | An administrator deletes a mount that gear uses.                                      | The dialog gives the number of cameras and lenses and offers only Close. The server answers 409 MOUNT_IN_USE. |
| MT7  | A camera and a lens from different brands use the same mount.                         | Both show it, and the roll lens choice lists the lens as “Same mount”, with the matching note.                |
| MT8  | Save a camera with a built-in lens, and an interchangeable camera with Unknown mount. | Both save. Unknown mount matches no lens.                                                                     |
| MT9  | On a 35mm camera and on a lens, open the mount choice.                                | The same list shows, by name, and any mount can be saved. A direct write with a missing mount ID is refused.  |
| MT10 | Filter cameras and lenses by mount.                                                   | Only gear with that mount shows.                                                                              |
| MT11 | Gear saved with Other before this delivery is opened.                                 | It shows Unknown mount.                                                                                       |
| MT12 | A photographer saves gear with a mount that an administrator just deleted.            | The form says “This mount was removed. Choose another.”, keeps the draft, and reloads the list.               |
| MT13 | A `user` opens the app.                                                               | Nothing of mount management loads, as the workspaces spec requires.                                           |

## Verification

- **API tests (Vitest):** MT2, MT3, MT4, MT5 and MT6 on the admin routes, name uniqueness ignoring case, stale writes, `gearCount` only on admin routes, and the migration.
- **Contract tests:** name length and the description limit.
- **Web end-to-end (Playwright):** MT1, MT3 to MT5, MT7 to MT12.
- MT13 is checked with the workspaces resource isolation test.

## Out of scope

Personal mounts, aliases, formats, flange distance, archiving, ordering the list by hand, adapters, compatibility matrices, electronic protocols, autofocus, metering and rangefinder coupling rules, image circle and coverage, mount conversions, syncing with external databases, submissions to the catalog and moderation, and a brand catalog.
