# Rollbound mobile app

Needs Flutter 3.50 or later.

Copy `env.example.json` to `env.json` and set `SERVER_URL` to the API's address. The API must list that address in `BETTER_AUTH_TRUSTED_ORIGINS`, or sign-in is refused. A release build accepts only `https`.

Set `LANDING_URL` to the website's address, which Settings links to for the terms of service and the privacy policy. On a phone over USB, a local one also needs `adb reverse tcp:8080 tcp:8080`.

To reach an API on your computer from an Android phone over USB, use `http://localhost:4000` and run `adb reverse tcp:4000 tcp:4000`.

`GOOGLE_ANDROID_CLIENT_ID` must be the **web** client ID, the API's `GOOGLE_CLIENT_ID`, despite its name: Google issues the token for that client. Google sign-in is Android only, and needs an Android OAuth client in the same Google Cloud project, for `com.vhnam.rollbound` and the SHA-1 of the signing key (`./gradlew signingReport` in `android/`).

Start a simulator or emulator, or connect a phone, then run this from the repository root:

```bash
pnpm dev:app
```

If `adb` is not on your `PATH`, it is in `platform-tools/` of the Android SDK (`sdk.dir` in `android/local.properties`).

## Offline

The app keeps a copy of the logbook and the changes not yet sent in a file on the phone, and applies some of the API's rules locally; the API stays authoritative. See [the offline spec](../../docs/specs/spec-mobile-offline.md).

## Tests

Run these in `apps/app`:

```bash
flutter analyze
flutter test
```

The end-to-end test runs on a phone or emulator against a local API. Start the API, run `adb reverse tcp:4000 tcp:4000`, then:

```bash
flutter test integration_test --dart-define-from-file=env.json
```

It creates a throwaway account and deletes it afterwards, and refuses to run when `SERVER_URL` is not a local address. **It removes the app from the device when it finishes.**
