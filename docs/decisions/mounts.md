# Mounts decisions

Decisions behind [Mounts](../specs/spec-mounts.md). The specification already includes them. Newest first.

## Administrators manage a fixed list, photographers only choose

**2026-12-12, Nam.** The first draft misread the brief. Mounts are a fixed list that administrators create for photographers to choose on a camera or lens form, and nothing else. A mount has a name and a description only. Administrators have full create, read, update and delete. Photographers can only get the list. This removes personal mounts, aliases, introduced-by, mount type, flange distance, diameter, introduction year, production status, formats, reference links and images, archiving, the Source tabs, the user Mounts screens, and the catalog order. It replaces the earlier decisions “Formats are a hint” and “Brand as free text”, and the personal-mount part of “Other becomes Unknown mount”.

**2026-12-12, Claude (to confirm).** Delete is refused while any camera or lens uses the mount, so no gear loses its mount, and archiving is not needed. The list is ordered by name, since the catalog order is gone.

## Other becomes Unknown mount

**2026-12-12, Nam.** “Other” becomes “Unknown mount”, for gear whose mount is not known. Saved gear with Other shows Unknown mount.
