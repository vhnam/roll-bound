# Lab Receipts

This specification records a future feature. It does not block [Film Rolls](spec-film-rolls.md) or [Scanners](spec-scanners.md).

A receipt records an amount spent on film services and links it to the rolls involved. It supports a single total, separate receipts for smaller orders, and an itemized record. Lab practices and the amount of detail a photographer wants to keep can differ.

## Rolls and receipts

- A receipt can link to several rolls, including rolls of different stocks and formats and multiple rolls of the same stock and format.
- Each linked roll remains a separate roll. Show its title, Roll ID and exposure capacity when recorded, so the photographer can distinguish, for example, 24- and 36-exposure rolls.
- A photographer can record separate receipts for separate orders. Each receipt links to the rolls it covers.
- A lab's order or receipt code belongs to the receipt. A code attached to a negative and used to identify it can instead be recorded as the roll's lab negative code.

## Amounts and detail

- A photographer can record only the total amount and currency for a receipt. Itemized charges are optional.
- A photographer who wants more detail can record charges such as development, scanning, surcharges and discounts. A line can link to one or more rolls where that association is known.
- Do not require a total or a shared charge to be divided among rolls. An unknown per-roll cost stays unknown.
- The exact fields, validation, relationship between itemized lines and the total, and treatment of taxes and currency remain to be designed.

## Relationship to roll and scan costs

Film Rolls currently records an optional processing cost per roll, and Scanners records an optional cost per scan. Per-scan cost is expected to be uncommon. Revisit whether and how to keep it when this feature is designed; do not treat it as a prerequisite for Film Rolls.

Before implementing receipt totals or spending summaries, define how receipt amounts relate to roll processing costs and scan costs. The same expense must not be counted twice. Do not assume a receipt total can be allocated equally among its rolls.

## Open design work

- Define receipt creation and editing, lab association, dates, and roll selection.
- Define whether and how a receipt or its lines link to particular development and scan records, including work performed by different labs.
- Define how a photographer records a receipt when some rolls are not yet in the app.
- Define editing, deletion and conflict behavior, authorization, API, persistence, and acceptance criteria.
- Decide whether receipts support attachments and spending summaries; neither is required by this draft.
