# Rollbound mobile app

Needs Flutter 3.50 or later.

Copy `env.example.json` to `env.json` and set `SERVER_URL` to the API's address. The API must list that address in `BETTER_AUTH_TRUSTED_ORIGINS`, or sign-in is refused. A release build accepts only `https`.

To reach an API on your computer from an Android phone over USB, use `http://localhost:4000` and run `adb reverse tcp:4000 tcp:4000`.

`GOOGLE_ANDROID_CLIENT_ID` must be the **web** client ID, the API's `GOOGLE_CLIENT_ID`, despite its name: Google issues the token for that client. Google sign-in is Android only, and needs an Android OAuth client in the same Google Cloud project, for `com.vhnam.rollbound` and the SHA-1 of the signing key (`./gradlew signingReport` in `android/`).

Start a simulator or emulator, or connect a phone, then run this from the repository root:

```bash
pnpm dev:app
```
