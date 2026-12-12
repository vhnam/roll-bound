# Account Management decisions

Decisions behind [Account Management](../specs/spec-account-management.md). The specification already includes them. Newest first.

## Closing is confirmed, and no theme shortcut

**2026-12-12, Nam.** The sign-in page says that the account was archived or deleted, and signing in again says it is restored. The `D` shortcut is removed: it switched the theme unexpectedly and replaced System. From a microinteraction review.

## Administrators cannot delete their account

**2026-12-12, Nam.** Delete is refused for an admin until the operator sets the role back to `user`, so no screen removes a role and the last administrator cannot vanish by accident. The cost: an operator deleting their own admin account runs one command first. Archive is not affected.

## Language is a separate specification

**2026-12-12, Nam.** Choosing a language moved to [Language](../specs/spec-language.md), to be built later.

## Archive and delete

**2026-12-12, Nam.** The account can be archived or deleted. Delete erases the account and everything it owns, which is an exception to soft delete. Archive signs out everywhere and keeps the data, and the next sign-in restores the account. The cost: with all data private to its owner, archiving has little visible effect beyond signing out.

## Theme stays in the browser

**2026-12-12, Nam.** The theme is not stored on the account. Until someone chooses, it follows the device.
