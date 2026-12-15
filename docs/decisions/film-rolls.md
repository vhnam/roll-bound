# Film Rolls decisions

Decisions behind [Film Rolls](../specs/spec-film-rolls.md). The specification already includes them. Newest first.

## Camera on a saved loading record

**2026-12-14, Nam.** A saved loading record keeps its camera. Edit roll does not offer a camera choice for that record, regardless of the roll's status.

## Scan history and scanner models

**2026-12-14, Nam.** Keep a roll's history of individual scans, including the lab, scanner model and date when known. A scanner is the machine model; a scan record describes one scan and does not contain image files.

## One loading per roll

**2026-12-14, Nam.** A roll records at most one loading. Unloading marks it Exposed, even if not all frames were used. Reloading and Partially exposed are outside this delivery.

## Storage details in roll notes

**2026-12-14, Nam.** Storage condition, location and notes are not separate fields. A photographer can record storage details in the roll’s notes. The storage filter, list column and bulk storage update are removed.

## Inventory is a view of Rolls

**2026-12-13, Nam.** The separate Inventory page duplicated Rolls. Its counts by stock and format are now the By stock view of the Available tab. The view is kept because several rolls of one stock look alike in a list of rolls.

**2026-12-15, Nam.** By roll is the view selected first. Opening a roll is the common action, and By stock made it two steps. By stock stays as the second view for counts.

## Labs by reference

**2026-12-12, Claude, from the lab brief.** The free-text lab becomes a development lab and a separate scanning lab, each a lab from [Labs](../specs/spec-labs.md) or self-done. A Record scanning action records scanning without changing the status. Not yet confirmed by Nam.

## Rolls get their own specification

**2026-12-11, Nam.** Film rolls follow their own brief, with the full lifecycle, so their rules moved out of the film stocks specification. This replaces the earlier decision there to define only a roll inventory with statuses set by hand.

## Sheet film per box

**2026-12-11, Nam.** A roll of sheet film is one box.

## Shooting ISO up to 25,600

**2026-12-13, Nam.** A roll stores its shooting ISO, from 1 to 25,600, separately from the stock's Box ISO. It starts from the Box ISO value or the geometric midpoint of its range. The photographer can change it; changing the stock does not change an already saved roll's shooting ISO.
