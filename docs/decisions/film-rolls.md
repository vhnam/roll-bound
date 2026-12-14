# Film Rolls decisions

Decisions behind [Film Rolls](../specs/spec-film-rolls.md). The specification already includes them. Newest first.

## Inventory is a view of Rolls

**2026-12-13, Nam.** The separate Inventory page duplicated Rolls. Its counts by stock and format are now the By stock view of the Available tab. The view is kept because several rolls of one stock look alike in a list of rolls.

## Labs by reference

**2026-12-12, Claude, from the lab brief.** The free-text lab becomes a development lab and a separate scanning lab, each a lab from [Labs](../specs/spec-labs.md) or self-done. A Record scanning action records scanning without changing the status. Not yet confirmed by Nam.

## Rolls get their own specification

**2026-12-11, Nam.** Film rolls follow their own brief, with the full lifecycle, so their rules moved out of the film stocks specification. This replaces the earlier decision there to define only a roll inventory with statuses set by hand.

## Sheet film per box

**2026-12-11, Nam.** A roll of sheet film is one box.

## Shooting ISO up to 25,600

**2026-12-13, Nam.** A roll stores its shooting ISO, from 1 to 25,600, separately from the stock's Box ISO. It starts from the Box ISO value or the geometric midpoint of its range. The photographer can change it; changing the stock does not change an already saved roll's shooting ISO.
