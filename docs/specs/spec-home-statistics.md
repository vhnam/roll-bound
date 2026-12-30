# Home Statistics

Home shows which film the photographer records and where their film money goes.

This specification depends on [Film Rolls](spec-film-rolls.md) and extends Home in the [MVP release](spec-mvp-release.md).

## Problem Statement

I can see which rolls need my attention, but not what I have been buying. To learn which brands I use, or how much I have paid each shop, I have to go through the inventory and add it up myself.

## Solution

A summary line and two tables on Home, calculated from the photographer's rolls: **Film by brand** and **Film spending by source**. They follow the photographer's own spreadsheet, without the figures that Home already shows. “Source” is the roll's “Where you got it” value.

## User Stories

1. As a photographer, I want to see how many rolls I have recorded for each brand, so that I know which brands I rely on.
2. As a photographer, I want one line for each brand, so that a brand with many film stocks does not stretch the table.
3. As a photographer, I want brands and sources in name order, so that I can find one quickly.
4. As a photographer, I want rolls of every status counted, so that film I have already developed or discarded is still part of my history.
5. As a photographer, I want to see how much I paid for film at each source, so that I know where my money goes.
6. As a photographer, I want to see how many priced rolls are behind each total, so that I can judge the total.
7. As a photographer who buys abroad, I want a separate total for each currency, so that no total depends on an exchange rate I did not choose.
8. As a photographer, I want “Film Shop” and “ film shop ” counted as one source, so that my typing does not split a shop.
9. As a photographer, I want priced rolls with no source grouped as “Source not recorded”, so that no spending disappears.
10. As a photographer, I want rolls with no price left out of the totals, so that an unknown price is never counted as zero.
11. As a photographer with no priced roll, I want no spending section, so that Home shows no empty block.
12. As a photographer, I want the statistics to follow my corrections and deletions, so that I can trust them on the next visit.
13. As a photographer, I want the statistics in English or Vietnamese, with amounts written for my language, so that I can read them easily.
14. As a new photographer, I want Home to keep its first-use guidance until I have rolls, so that empty statistics do not distract me.
15. As a photographer, I want my total rolls, total spent and average price per roll, so that I know the size of my collection and its cost.
16. As a photographer, I want each figure on Home once, so that I do not read the same number twice.
17. As a photographer, I want the total spent for each brand, so that I can compare what brands cost me.

## Implementation Decisions

- Calculate the summary and the tables in the web app from the shared film roll list query that Home already uses. There is no new route, contract, table or stored total.
- Include every roll, whatever its status.
- Count by the brand that each roll carries. Merge brands that differ only in case or spacing, as for sources. Do not list its film stocks. A brand with no priced roll shows a dash for its total.
- A spending total is the sum of purchase prices. Leave out processing costs, scan costs and lab receipts.
- Keep one total per currency. Do not convert.
- Merge sources that differ only in case or spacing, and show the spelling from the first of those rolls in the list. Do not merge other spellings. Priced rolls with no source come last.
- Order brands and sources by name.
- The average price is per currency: its total divided by the number of rolls priced in it. An unpriced roll does not lower it.
- The source table counts priced rolls only.
- The tables are read-only and do not link to the inventory.
- Show no rolls-by-status table and no total rows: the status counts at the top of Home and the summary line cover them.
- Show Loaded and Sent to lab side by side. A lone one takes the whole row.
- Show the summary line, then the two tables side by side, below the other Home sections, with a rule above them. Home's loading, failed and empty states cover them.

## Testing Decisions

- A good test gives a list of rolls and asserts on the counts and totals that come out, not on layout or copy.
- One seam: the functions that turn rolls into price totals, brand rows and source rows. Cover ordering, merged spellings, separate currencies, a missing source and an unpriced roll.
- Prior art: the unit test of Home's elapsed-days calculation.

## Out of Scope

- Lab, processing and scan spending.
- Currency conversion and a grand total across currencies.
- Date ranges, filters and charts.
- Links from a statistic to the matching rolls.
- A suggested or managed list of sources.
- Export.

## Price Comparison

**Not built.** Where it is shown is not decided.

A total spent does not say whether a source is cheap or expensive, because it mixes stocks, formats and expired film.

### User Stories

1. As a photographer, I want to compare what each source charged for one film stock, so that I know where to buy it again.
2. As a photographer, I want film that was expired when I got it priced apart from film in date, so that a cheap expired roll does not make a source look cheap.
3. As a photographer, I want to see how many rolls are behind each price and when I last bought there, so that I can judge how far to trust it.

### Implementation Decisions

- Compare only rolls of the same film stock, format, exposure capacity and currency. Each such combination is its own table. A roll with no exposure capacity goes in a “Not recorded” group.
- Rows are sources, merged as above. Columns are the condition at purchase: **In date**, **Expired** and **Unknown**.
- A cell shows the average price per roll, the number of rolls and the latest received date when recorded.
- Condition at purchase compares the roll's expiry with its received date, never with today. With an expiry month, the roll expired after that month's last day. With a year only, it is in date when received in an earlier year and expired when received in a later one. In the same year, or with no expiry or no received date, it is Unknown. Never infer a month.
- Leave out rolls with no price and rolls priced at zero, such as gifts.
- Do not rank sources or name a cheapest one. Prices from different years are not equivalent.

### Testing Decisions

- Functions from rolls to rows. Cover each condition at purchase, the year-only cases, separate formats, capacities and currencies, and zero prices.

### Assumptions

- A cell shows an average, not a median or a range. This was not confirmed.

### Out of Scope

Price per frame, date filters and charts over time.
