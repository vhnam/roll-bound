# Language

Rollbound is used in English or Vietnamese. A signed-in person chooses the language on the [Account](spec-account-management.md) screen, and it follows their account to every device.

The decisions behind this specification are recorded in [docs/decisions/language.md](../decisions/language.md).

**Status:** Required for [MVP Release](spec-mvp-release.md). The requirements are the sections up to “Out of scope”. “Design” is a recommendation.

**Desktop first.** As in the rest of the app, phone layouts are deferred.

## Choosing

- The choices are English and Tiếng Việt, each listed under its own name.
- A choice applies at once, without a Save button or a sign-out, and survives a reload.
- The language is stored on the account and applies on every device. A device that is already open picks it up on its next page load.
- Until the person chooses, the language follows the device: Vietnamese if the browser's preferred language is Vietnamese, and English otherwise.
- Signed-out screens use the language last used in that browser.

## What is translated

- Every web screen, including both workspaces and sign-in: text, validation and error messages, dates and numbers.
- The password reset email uses the account's language. If none was chosen, it uses the language of the browser that asked for it.
- What people typed and catalog data are not translated.

## Out of scope

Translating the landing page, and languages other than these two.

## Design

- Stored as a `language` field on the Better Auth user, like `role`: `input: false` and no default, added with `pnpm auth:migrate`. The values are defined in `@roll-bound/contracts`.
- Saving it: `PUT /api/account/language`, beside the existing account routes. It changes only the caller's own language. Add it to the web proxy allowlist.
- Rendering: the account's language for a signed-in person, else `Accept-Language`. Signed out: a cookie that remembers the last one used, else `Accept-Language`. The server renders the right text and `<html lang>`, and addresses get no language prefix. `next-intl` is the suggested library.
- Reset email: `user.language`, else the cookie or `Accept-Language` of the reset request. The web proxy must forward `accept-language`.

## Acceptance criteria

| ID  | Action                                                              | Observable result                                                    |
| --- | ------------------------------------------------------------------- | -------------------------------------------------------------------- |
| LG1 | Someone picks Tiếng Việt and reloads.                               | Screens and messages are in Vietnamese. Their own data is unchanged. |
| LG2 | Someone using Tiếng Việt asks for a password reset.                 | The email is in Vietnamese.                                          |
| LG3 | Someone picks Tiếng Việt, then signs in on a device set to English. | That device is in Vietnamese.                                        |
