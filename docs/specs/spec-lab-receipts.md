# Lab Receipts

A **receipt** records an amount spent on film services and links it to the rolls involved. It supports a single total, separate receipts for smaller orders, and an itemized record. Lab practices and the amount of detail a photographer wants to keep can differ.

This specification depends on [Film Rolls](spec-film-rolls.md) and [Labs](spec-labs.md). It does not block them or [Scanners](spec-scanners.md).

**Desktop first.** As in the rest of the app, phone layouts are deferred.

## Rolls and receipts

- A receipt can link to several rolls, including rolls of different stocks and formats and multiple rolls of the same stock and format.
- A roll can be on several receipts, so that a photographer can record separate receipts for separate orders.
- A receipt can be saved with no rolls or with only some of them, and more can be linked later. This is how a photographer records a receipt when some rolls are not yet in the app.
- Each linked roll remains a separate roll. Show its title, Roll ID and exposure capacity when recorded, so the photographer can distinguish, for example, 24- and 36-exposure rolls.
- A roll in any status can be linked. Linking or unlinking changes no roll field and not the roll's `version`.
- A lab's order or receipt code belongs to the receipt. A code attached to a negative and used to identify it can instead be recorded as the roll's lab negative code.

## Fields

### Receipt

| Field      | Required | Values and rules                                                                      |
| ---------- | -------- | ------------------------------------------------------------------------------------- |
| Total      | Yes      | Amount and currency, with the same rules as a roll's purchase price. Zero is allowed. |
| Date       | No       | A date, not in the future.                                                            |
| Lab        | No       | A lab ([Labs](spec-labs.md)). It need not match the lab recorded on the linked rolls. |
| Order code | No       | Text, up to 200 characters. Two receipts may have the same code.                      |
| Rolls      | No       | Up to 100 of the photographer's rolls, each listed once.                              |
| Lines      | No       | Up to 50 line items, kept in the order entered.                                       |

### Line item

| Field       | Required | Values and rules                                                                     |
| ----------- | -------- | ------------------------------------------------------------------------------------ |
| Type        | Yes      | Development, Scanning, Develop + Scan, Surcharge or Discount.                        |
| Title       | No       | Text, up to 200 characters.                                                          |
| Description | No       | Markdown with bold, italic and lists, up to 2,000 characters.                        |
| Amount      | Yes      | Zero or more, in the receipt's currency. A discount is entered as a positive number. |
| Rolls       | No       | Any of the receipt's linked rolls, each listed once.                                 |

- The total is what the photographer entered. It is never calculated from the lines, and the lines need not add up to it.
- Do not require a total or a shared charge to be divided among rolls. An unknown per-roll cost stays unknown.
- Removing a roll from the receipt also removes it from the lines.

## Relationship to roll and scan costs

Receipts are independent of a roll's processing cost ([Film Rolls](spec-film-rolls.md)) and a scan's cost ([Scanners](spec-scanners.md)). Both fields stay. The app never copies a value between them and a receipt, and never adds them together, so no expense is counted twice.

## Lab and roll changes

- The lab choice follows [Labs](spec-labs.md): a receipt keeps an archived lab it already names, labelled “Archived”, and a newly chosen lab must be active. A receipt shows the lab's current name.
- A deleted roll disappears from every receipt and its lines. The receipt, its amounts and its `version` stay.
- Deleting the account deletes its receipts.

## Screens

### Receipts list

- **Receipts** is in the User Workspace navigation, in the Film group, at `/film/receipts`.
- It lists the photographer's receipts, newest date first, with undated receipts last and then the most recently added first. It uses the list frame and pagination of the other lists.
- Each row shows the order code, date, lab, total and number of rolls. A value that is not recorded shows as the other lists show it.
- The page has **Add receipt**. Each row opens Edit receipt, and its menu has Edit and Delete.

### Add and edit

- Add receipt (`/film/receipts/new`) and Edit receipt (`/film/receipts/{id}/edit`) are full screens with the same header row, Save behavior, unsaved-changes prompt, conflict handling and recovery as the gear screens. Their main actions are **Add receipt** and **Save changes**.
- There is no separate details screen.
- The currency starts unset. The lab choice offers no **Add lab** action.
- The roll choice lists the photographer's rolls by title, Roll ID and exposure capacity, can be searched by title or Roll ID, and shows the chosen rolls.
- Each line has its title, type, amount, description and rolls, chosen from the receipt's rolls, and can be removed. **Add line** adds one.

### Delete

Delete is in the row menu and in the Edit screen’s header. It asks for confirmation, saying that the deletion is permanent. It changes no roll.

### Roll page

A roll that is on at least one receipt has a **Receipts** section on its details screen. Each entry shows the date, lab, order code and total, and opens Edit receipt. The total is labelled as the whole receipt's, not as the roll's cost. A roll with no receipt shows no section.

## Authorization, API and persistence

A receipt belongs to one account. Only that account can see or change it, administrators included: another account's receipt answers 404 NOT_FOUND. Every route needs a session.

| Route                                           | Input                             | Result                                         |
| ----------------------------------------------- | --------------------------------- | ---------------------------------------------- |
| GET /api/lab-receipts                           | None                              | 200 with the caller's receipts, in list order. |
| GET /api/lab-receipts/{id}                      | None                              | 200 with the receipt.                          |
| POST /api/lab-receipts                          | `id` and the fields               | 201 with the new receipt.                      |
| PUT /api/lab-receipts/{id}                      | Every field and `expectedVersion` | 200 with the updated receipt.                  |
| DELETE /api/lab-receipts/{id}?expectedVersion=… | Last displayed version            | 200 with `{id}`.                               |

- Creation uses a client-generated ID and updates use `expectedVersion`, and both follow “Unconfirmed writes” in the gear spec. A used ID, a deleted receipt's included, answers 409 ID_IN_USE. A stale write answers 409 STALE_VERSION. Responses are `Cache-Control: no-store`.
- A create may leave out an optional field. An update sends every field, so a missing one never clears a saved value.
- A refused field answers 400 INVALID_INPUT with its path. A roll that is missing, deleted or another account's is refused on `rollIds`, and a line's roll that is not on the receipt on `lines.{index}.rollIds`. A lab that is missing, another account's, or archived and not already the receipt's is refused on `labId`.
- A response also has `labName`, `labStatus`, `version` and `createdAt`. `rollIds`, on the receipt and on its lines, names only rolls that still exist. The web app takes each roll's title, Roll ID and exposure capacity from the roll list.
- A storage failure answers 503 RECEIPT_UNAVAILABLE.
- Shapes, value lists and codes are in `@roll-bound/contracts`.
- `lab_receipts`: keyed by owner and ID, with `lab_id` referencing `labs`, `total` and `lines` as JSON, `roll_ids` as a UUID array, `version`, `created_at`, `updated_at` and `deleted_at`. The owner references the account and cascades on its deletion. A write checks its rolls and lab in the same transaction.

## Assumptions

These choices were not part of the confirmed requirements. Change them here if they are wrong.

- The total and currency are required, and every other field is optional.
- A receipt has no description or notes field. Only its lines do.
- A line's rolls must be rolls of the receipt, and lines use the receipt's currency. Line amounts are never negative.
- The limits of 100 rolls, 50 lines, 200 characters and, for a line's description, 2,000 characters.
- Receipts can be deleted.
- The list has no search, filters or sort choices, and there is no details screen.
- The receipt's lab choice has no **Add lab** action, and the roll page has no **Add receipt** action.
- Taxes are not recorded separately: the total is what was paid.
- A receipt or line does not link to a particular development or scan record.

## Out of scope

Attachments, spending summaries and reports, currency conversion, dividing a total among rolls, and importing receipts.

## Acceptance criteria

| ID   | Action                                                                                          | Expected result                                                                              |
| ---- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| LR1  | Add a receipt with only a total and currency.                                                   | It is saved and listed, with no date, lab, code, rolls or lines.                             |
| LR2  | Add a receipt with two rolls of one stock and one of another, then edit it to add a fourth.     | All four are linked, each shown with its title, Roll ID and exposure capacity.               |
| LR3  | Save lines whose amounts do not add up to the total, one of them a discount linked to one roll. | The total and every line are saved as entered.                                               |
| LR4  | Remove a linked roll that a line names, then save.                                              | The roll is gone from the receipt and from the line.                                         |
| LR5  | Send a line naming a roll that is not on the receipt.                                           | 400 on `lines.{index}.rollIds`. Nothing is saved.                                            |
| LR6  | Link another account's roll or a deleted roll.                                                  | 400 on `rollIds`. Nothing is saved.                                                          |
| LR7  | Choose another account's lab or an archived lab, then edit a receipt whose lab was archived.    | 400 on `labId`. The second receipt keeps its lab, labelled “Archived”, and saves.            |
| LR8  | Delete a linked roll.                                                                           | The receipt stays with its total and no longer lists that roll.                              |
| LR9  | Delete a receipt.                                                                               | It leaves the list and the roll pages. Its rolls do not change.                              |
| LR10 | Save an edit based on an old version, then delete with an old version.                          | 409 STALE_VERSION both times. Nothing changes, and the Edit screen offers conflict handling. |
| LR11 | Another account, an administrator included, requests, edits or deletes a receipt.               | 404 NOT_FOUND. Nothing changes.                                                              |
| LR12 | Open a roll on two receipts, then a roll on none.                                               | The first shows both. The second shows no Receipts section.                                  |
| LR13 | Record a roll's processing cost and a scan cost, then add a receipt for that roll.              | The three values stay as entered, and no sum appears anywhere.                               |
| LR14 | Send a create whose response is lost, then retry it.                                            | One receipt exists.                                                                          |
| LR15 | Save a Develop + Scan line with a title and description, then open a line saved without either. | The first is kept as entered. The second shows both blank and saves.                         |

## Tests

- **API tests (Vitest):** LR1, LR3, LR5–LR11, LR14, LR15.
- **End-to-end tests (Playwright):** LR2, LR4, LR12, and adding, editing and deleting a receipt.
