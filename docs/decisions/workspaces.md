# Workspaces and Roles decisions

Decisions that amend [Workspaces and Roles](../specs/spec-workspaces.md). The specification already includes them. Newest first.

## Not found after a refused admin request

**2026-12-12, Nam.** A refused admin request on an open screen shows the “not found” page, as when the address is reloaded. Unsaved values are dropped. This replaces the “admin access was removed” message of the 2026-12-11 decision.

## Shell placeholder before the session check

**2026-12-12, Nam.** Each workspace layout shows the shell placeholder at once and checks the session under it, so a first switch never looks stuck. The cost: a `user` at an admin address gets the “not found” page with status 200, not 404. The switcher items are links, and are disabled while a switch is pending. From a microinteraction review of the branch.

## Switcher in the sidebar header

**2026-12-12, Nam.** The workspace switcher is the sidebar header, as in the shadcn team switcher. An administrator sees the current workspace name under Rollbound, with a menu to switch. A `user` sees the tagline “Analog Film Tracker” instead. This replaces the “Admin” badge and the account-menu switch of the previous decision.

## Workspace switch and admin feedback

**2026-12-11, Nam.** The sidebar header names the current workspace, with an “Admin” badge in the Admin Workspace, and is the main switch for administrators. Switching shows a pending state and a shell placeholder. A refused admin request on an open screen says that admin access was removed. The “not found” page links to Home. From a microinteraction review of the switch.

## Not found and the admin-only switch

**2026-12-11, Nam.** A `user` who opens an admin address sees “not found”. Only an administrator can switch workspaces; a `user` has no switch.
