# Architecture

Rollbound tracks analog film photography.

This document defines architectural responsibilities, boundaries and key decisions. Update it only when these change.

For setup, see the [README](../README.md). For working rules, see [AGENTS.md](../AGENTS.md), the [coding standard](rules/coding-standard.md) and the `AGENTS.md` of each app.

## System overview

```text
Browser ──> Web app (Next.js) ──> API (NestJS) ──> PostgreSQL
                                       └──> SMTP

Mobile app (Flutter) ──> API

Browser ──> Landing page (Next.js)
```

The web app provides a same-origin proxy for approved API routes.

## Ownership

| Component            | Responsibility                                                     |
| -------------------- | ------------------------------------------------------------------ |
| `apps/web`           | User workflows, presentation, client state and API proxy           |
| `apps/api`           | Business rules, authentication, authorization and data persistence |
| `apps/landing`       | Public content                                                     |
| `apps/storybook`     | UI component development and documentation                         |
| `packages/contracts` | Shared API schemas, types, value lists and error codes             |
| `packages/ui`        | Shared UI components and styles                                    |

## Architectural boundaries

- The API is authoritative for business rules, authorization and stored data.
- The mobile app keeps a copy of the logbook and a queue of unsent changes on the phone, and applies some of the API's rules to them so that it works with no connection. The API checks each change again and stays authoritative. See [Use the logbook with no connection](specs/spec-mobile-offline.md).
- The API checks input, sessions, data ownership and the origin of writes, independently of the web app. Every route needs a session unless it is marked public.
- In production, the web app and the mobile app reach the API. The API is therefore public, and each of its routes checks access itself.
- The web proxy does not duplicate business logic.
- Session cookies are HttpOnly and host-only. Session tokens never reach browser JavaScript or response bodies that the browser can read.
- In the web app, dependencies point from `app/` to `features/` to `shared/`, never back. Features do not import each other.
- Only `app/` imports `server/`, and server code never enters browser bundles.
- Shared packages do not depend on an application. `packages/contracts` holds no database tables, server code or UI text.

## Key decisions

- **Same-origin proxy:** the browser has one origin for API requests, session cookies, email links and OAuth callbacks.
- **Shared contracts:** the web app and the API do not drift apart.
- **Domain-oriented organization:** related behavior stays together, and coupling stays limited.
- **Separate landing application:** public content stays apart from signed-in workflows.
- **Database schema ownership:** Better Auth manages the authentication tables and Drizzle manages the application tables, on one connection pool. Never run `drizzle-kit push`, because it may propose removing the Better Auth tables.
- **Soft delete:** deleted rows are kept, and the ID of a deleted gear item cannot be used again. Deleting an account is the exception: it erases the account and everything it owns.
