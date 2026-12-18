# Mounts decisions

Decisions behind [Mounts](../specs/spec-mounts.md). The specification already includes them. Newest first.

## A roll records the mount name, not a reference

**2026-12-18, Nam.** When a roll is loaded, `film_roll_sessions` copies the camera's and the lens's mount names into `camera_mount_name` and `lens_mount_name` (`FilmRollsService.addSession`), so a later rename or deletion of the mount leaves recorded rolls unchanged (gear spec AC27). The roll details screen shows them as “Recorded camera mount” and “Recorded lens mount”. The API test “keeps the mount names as recorded” in `apps/api/test/film-rolls.e2e-spec.ts` covers the rename.

## Administrators manage a fixed list, photographers only choose

**2026-12-12, Nam.** The first draft misread the brief. Mounts are a fixed list that administrators create for photographers to choose on a camera or lens form, and nothing else. A mount has a name and a description only. Administrators have full create, read, update and delete. Photographers can only get the list. This removes personal mounts, aliases, introduced-by, mount type, flange distance, diameter, introduction year, production status, formats, reference links and images, archiving, the Source tabs, the user Mounts screens, and the catalog order. It replaces the earlier decisions “Formats are a hint” and “Brand as free text”, and the personal-mount part of “Other becomes Unknown mount”.

**2026-12-12, Claude (to confirm).** Delete is refused while any camera or lens uses the mount, so no gear loses its mount, and archiving is not needed. The list is ordered by name, since the catalog order is gone.

## Other becomes Unknown mount

**2026-12-12, Nam.** “Other” becomes “Unknown mount”, for gear whose mount is not known. Saved gear with Other shows Unknown mount.
