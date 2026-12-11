# Mounts

A **mount** is a lens attachment system, such as Leica M or Nikon F. Cameras and lenses refer to it. It belongs to no camera, lens, brand or owner, and several brands can make gear for the same mount.

This specification defines the public mount catalog, maintained in the Admin Workspace, and personal mounts, which photographers add for mounts the catalog does not have. It changes how [Gears Management](spec-gears-management.md) chooses and matches mounts; “Changes to gear” lists those changes, and the gear spec already includes them. It depends on [Workspaces and Roles](spec-workspaces.md).

The decisions behind this specification are recorded in [docs/decisions/mounts.md](../decisions/mounts.md).

**Desktop first.** As in the rest of the app, phone layouts are deferred.

## Scopes

| Scope    | Owner       | Who can see it          | Who can change it                      |
| -------- | ----------- | ----------------------- | -------------------------------------- |
| Public   | The system  | Every signed-in account | Administrators, in the Admin Workspace |
| Personal | One account | Its owner only          | Its owner, in the User Workspace       |

- Public and personal mounts have the same fields and validation, as film stocks do. Only the scope and who may write differ.
- A personal mount needs no approval, and never becomes public. An administrator cannot see or change anyone's personal mounts.
- The 22 mounts seeded by the gear delivery are the public catalog.

## Fields

Only the name is required, so a mount with unknown specifications can still be recorded.

| Field             | Required | Values and rules                                                                                                                                |
| ----------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Name              | Yes      | Text, up to 200 characters, such as “Leica M”.                                                                                                  |
| Aliases           | No       | Up to 20 other or historical names, each up to 200 characters, such as “M39” and “L39” for LTM. Search finds a mount by any of them.            |
| Introduced by     | No       | Text, up to 200 characters: the brand or maker that introduced it, such as “Leitz”. Free text, as brands are elsewhere.                         |
| Mount type        | No       | Bayonet, screw, breech-lock or other.                                                                                                           |
| Flange distance   | No       | Millimeters, more than 0 and up to 200, with up to two decimals, such as 27.8.                                                                  |
| Mount diameter    | No       | Millimeters, the same rules as flange distance.                                                                                                 |
| Introduction year | No       | A year from 1839 to the current year.                                                                                                           |
| Production status | Yes      | In production, discontinued, or unknown. Starts at unknown.                                                                                     |
| Formats           | No       | Any of 35mm, 120, 110, 127 and sheet film: the formats its cameras usually use. Only orders the mount choice on a camera form. Never limits it. |
| Description       | No       | Rich text, the same Tiptap field and 2,000-character limit as gear notes.                                                                       |
| Reference website | No       | An `https://` address, up to 500 characters. Opens in a new tab.                                                                                |
| Reference images  | No       | Deferred, as film stock images are, until image storage is chosen.                                                                              |
| Status            | Yes      | Active or archived. Starts at active. Set by Archive and Restore, not by the form.                                                              |

- A name or alias is compared after trimming, collapsing spaces and ignoring case.
- Among public mounts, each name and alias belongs to one mount only. Among one account's personal mounts, the same holds. A personal mount may share a name with a public mount; its form then says “The catalog already has Leica M.”, with a link to it, and still saves.
- Renaming a mount keeps the old name as an alias, so searches by the old name still find it.
- Production status and status are independent. A discontinued mount stays active and can be chosen for new gear.
- Mount information never depends on film format or on any maker: formats are only a hint.

## Unknown mount

Gear whose mount is not known records **Unknown mount**: no mount record, as “Other” was before. Saved gear with Other now shows Unknown mount. A known mount that is missing from the catalog is added as a personal mount instead.

## Archive and restore

- Archive takes a mount out of discovery and out of the mount choice for new gear. Gear that has it keeps it, shows it with “Archived”, and still matches by it.
- An item with an archived mount keeps it on edit. After the photographer changes it, it cannot be chosen again.
- No mount is ever permanently deleted.
- Administrators archive and restore public mounts. A photographer archives and restores their own.

## Matching gear by mount

- A lens and a camera have the **same mount** when they refer to the same mount record, public or personal. Unknown mount never matches anything.
- The app always says “Same mount”, never “Compatible”. Wherever matching is shown, such as the mount details screen and the roll lens choice, it adds once: “The same mount usually fits, but autofocus, metering, aperture control and rangefinder coupling can still differ.”
- The app never treats two mounts as matching because of a similar flange distance, a shared maker or an alias.

## Discovering mounts (User Workspace)

The sidebar's **Gear** group has **Cameras**, **Lenses** and **Mounts**.

### Mount list

- The same list frame as the gear lists: the header row “Mounts” with **Add mount**, search, the results line with Clear, then the frame.
- **Source** tabs: All, Catalog and Mine, with counts. All starts selected. Personal mounts show a “Mine” badge.
- Search matches the name and aliases. Filters: Mount type and Introduced by. Sort: catalog order (the default, with personal mounts after the catalog, by name), name, or introduction year.
- Columns: Mount (name, with aliases below it), Type, Introduced by, Flange distance, and Your gear (the number of the photographer's own cameras and lenses with it).
- Under Mine, **Show archived** also shows the photographer's archived personal mounts. Archived public mounts never appear here.
- The list keeps its search, Source, filters and order in the query string.

### Mount details

- The name, every field that is set, the source, and the matching note.
- **Your gear with this mount**: the photographer's own cameras and lenses with it, owned and previously owned, each linking to its Edit screen. Nobody else's gear is counted or shown.
- Actions: **Add camera** and **Add lens** with the mount chosen. For a personal mount, also **Edit** and **Archive**, or **Restore** when archived.

### Personal mount screens

Add mount and Edit mount are full screens with the same header row, Save behavior, unsaved-changes prompt, conflict handling and recovery as the gear screens. Their main actions are **Add mount** and **Save changes**. Archive and Restore save immediately and offer Undo.

## Catalog management (Admin Workspace)

The Admin Workspace sidebar has **Mounts**, after Film stocks.

- The list title is “Mount catalog”. It shows only public mounts, with **Status** tabs: All, Active and Archived.
- **Add catalog mount** opens the same form as a personal mount, which says “Visible to every account.” above its fields.
- The catalog has a set order, which the mount choice and the user list follow. A new mount goes to the end. The row menu has **Move up** and **Move down**, then Edit, then Archive or Restore.
- The Archive confirmation says how many cameras and lenses use the mount, across all accounts, as a number only, such as “Used by 120 cameras and lenses. They keep it.”
- Changes reach every account the next time its mount list loads.

## Changes to gear

These change [Gears Management](spec-gears-management.md), which now says the same.

| Before                                                                | Now                                                                                                                                                                                                                      |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The mount choice lists the shared system list, then Other.            | It lists active public mounts in catalog order, then the photographer's active personal mounts marked “Mine”, then **Unknown mount**, then **Add a mount**, which opens Add mount and returns with the new mount chosen. |
| A camera's mount choice is limited to its film format.                | Mounts whose formats include the camera's format come first, under “Usually used with 35mm”, then all other mounts, under “Other mounts”. Nothing is hidden, and there is no format error.                               |
| The server refuses a mount whose formats do not include the camera's. | No format check.                                                                                                                                                                                                         |
| Other: no mount.                                                      | Unknown mount: no mount, labelled “Unknown mount” in lists and forms.                                                                                                                                                    |
| Cameras filter by format.                                             | Cameras also filter by mount, as lenses do.                                                                                                                                                                              |
| Retired mounts.                                                       | Archived mounts, with the same behavior.                                                                                                                                                                                 |
| Mount management is a follow-up for a SuperAdmin.                     | This specification, for the `admin` role.                                                                                                                                                                                |

## Authorization

The API enforces every rule; the web app only decides what is shown.

- Every route needs a session.
- `/api/admin/mounts` routes need the `admin` role and read and write public mounts only.
- `/api/mounts` writes create and change personal mounts only. The scope and owner come from the session. Updating a public mount's ID there answers 404 NOT_FOUND, as does another account's personal mount.
- A gear write is refused with 400 INVALID_INPUT on `mountId` for a mount that is missing, another account's personal mount, or archived and not already the item's mount.

## API

Writes use a client-generated ID for creation and `expectedVersion` for updates, and follow “Unconfirmed writes” in the gear spec.

| Method and path            | Who         | Input                                                            | Success                                                                                                                                                |
| -------------------------- | ----------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| GET /api/mounts            | Any account | Session only                                                     | 200 with every public mount, active and archived, and all of the caller's personal mounts, each with `scope` and `status`, in catalog order then name. |
| GET /api/mounts/{id}       | Any account | Session only                                                     | 200 with a public mount or the caller's personal mount.                                                                                                |
| POST /api/mounts           | Any account | ID and every writable field                                      | 201 with the saved personal mount.                                                                                                                     |
| PUT /api/mounts/{id}       | Owner       | Every writable field, `status` and `expectedVersion`             | 200 with the updated personal mount. Archive and Restore are this route with a new `status`.                                                           |
| GET /api/admin/mounts      | Admin       | Session only                                                     | 200 with every public mount, each with `gearCount`.                                                                                                    |
| POST /api/admin/mounts     | Admin       | ID and every writable field                                      | 201 with the saved public mount, placed last.                                                                                                          |
| PUT /api/admin/mounts/{id} | Admin       | Every writable field, `status`, `position` and `expectedVersion` | 200 with the updated public mount. Move up and Move down send a new `position`; the server shifts the others in the same transaction.                  |

- `GET /api/mounts` keeps returning archived public mounts, because gear that has one must show its name.
- A name or alias in use within the same scope answers 409 MOUNT_NAME_IN_USE, naming the field. A stale write answers 409 STALE_VERSION.
- `gearCount` counts cameras and lenses of every account, deleted ones excluded. Only administrators get it.
- Shapes, value lists and codes are in `@roll-bound/contracts`. `MOUNT_STATUSES` becomes active and archived.

## Persistence

- `mounts` gains a nullable `owner_id` (null for public), the new fields, and a nullable `position` (set for public mounts only). The formats check allows an empty list.
- `mount_names` gains `owner_id`, copied from its mount. Its unique index on the normalized name becomes two partial indexes: one for public names, one for each owner's personal names.
- A migration renames the status `retired` to `archived`. Seeded mounts keep their IDs, names, aliases, formats and order, and their other new fields stay empty.
- Gear rows keep their nullable `mount_id`: null now means Unknown mount.

## Design

This section is a recommendation for the plan, not a requirement.

- **Existing patterns reviewed:** the mounts module, `mount_names` and the rename-to-alias rule; the film stock spec's public and personal scopes, Source tabs and admin catalog; the shared list frame; the gear mount picker.
- **Chosen approach:** Extend the existing mounts module and the film stock pattern. One `mounts` service serves the user and admin controllers, which differ only in scope and guard. The web `features/gear/mounts` feature gains the list, details and form, and the admin routes reuse them.
- **Duplication risk:** Low. Mounts and film stocks share the scope rules but not their fields; a shared “scoped catalog” abstraction is not worth it for two cases.

## Acceptance criteria

| ID   | Action                                                                                       | Observable result                                                                                             |
| ---- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| MT1  | An administrator adds a public mount.                                                        | Every account finds it in Mounts and in the mount choice on its next load.                                    |
| MT2  | A `user` calls each admin mount route, through the proxy and straight at the API.            | 403 FORBIDDEN. Nothing changes.                                                                               |
| MT3  | Search for “M39”, “l39” and an old name after a rename.                                      | LTM is found each time.                                                                                       |
| MT4  | A photographer adds a personal mount from the mount choice on Add lens, then saves the lens. | The lens is saved with it. The mount shows “Mine”, and its details list the lens.                             |
| MT5  | Another account requests that personal mount, lists mounts, or saves gear with its ID.       | 404 for the mount. It is not listed. The gear is refused on `mountId`.                                        |
| MT6  | A camera and a lens from different brands use the same mount.                                | Both show it, and the roll lens choice lists the lens as “Same mount”, with the matching note.                |
| MT7  | Save a camera with a built-in lens, and an interchangeable camera with Unknown mount.        | Both save. Unknown mount matches no lens.                                                                     |
| MT8  | On a 35mm camera, open the mount choice.                                                     | 35mm mounts come first. Hasselblad V is under “Other mounts” and can be saved.                                |
| MT9  | Filter cameras and lenses by mount.                                                          | Only gear with that mount shows.                                                                              |
| MT10 | An administrator archives a mount that gear uses, then restores it.                          | The gear keeps it, labelled “Archived”, and still matches. It cannot be chosen for other gear until restored. |
| MT11 | A mount is marked discontinued.                                                              | It can still be chosen.                                                                                       |
| MT12 | Gear saved with Other before this delivery is opened.                                        | It shows Unknown mount.                                                                                       |
| MT13 | A `user` opens the app.                                                                      | Nothing of mount catalog management loads, as the workspaces spec requires.                                   |

## Verification

- **API tests (Vitest):** MT2, MT5, name uniqueness per scope, rename keeping the alias, archived mounts on gear writes, `gearCount` only on admin routes, Move up and Move down under concurrent edits, and the status migration.
- **Contract tests:** flange and diameter bounds, year bounds, `https://` only, alias count and length.
- **Web end-to-end (Playwright):** MT1, MT3, MT4, MT6 to MT12.
- MT13 is checked with the workspaces resource isolation test.

## Out of scope

Adapters, compatibility matrices, electronic protocols, autofocus, metering and rangefinder coupling rules, image circle and coverage, mount conversions, syncing with external databases, submissions to the catalog and moderation, and a brand catalog.
