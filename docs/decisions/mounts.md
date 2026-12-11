# Mounts decisions

Decisions behind [Mounts](../specs/spec-mounts.md). The specification already includes them. Newest first.

## Formats are a hint

**2026-12-12, Nam.** A mount keeps an optional list of film formats, used only to put the usual mounts first on a camera form. Every mount can be chosen for any camera, and the server no longer checks a camera's format against its mount. This replaces gear AC3's format limit.

## Other becomes Unknown mount

**2026-12-12, Nam.** “Other” becomes “Unknown mount”, for gear whose mount is not known. A known mount missing from the catalog is added as a personal mount. Saved gear with Other shows Unknown mount.

## Brand as free text

**2026-12-12, Claude.** “Introduced by” is free text, following Nam's film stock decision: Rollbound has no brand reference data, which the brief asked to reuse.
