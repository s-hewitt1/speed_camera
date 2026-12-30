# View Speed Camera NZ on an iPhone with Expo Go

The App Store build of **Expo Go** currently supports **Expo SDK 54**. This
project is on SDK 54 so you can open it on a physical iPhone without an Apple
Developer account or an EAS build.

Expo Go is a playground, not a store binary. Location permission, splash, and
the home-screen icon can differ from a production or development build. For
TestFlight / App Store, keep using `docs/IOS_TESTING.md`.

## 1. Install Expo Go

On the iPhone, install **Expo Go** from the App Store (free).

## 2. Install and build the workspace

From the repository root:

```bash
pnpm install
pnpm build
```

`pnpm build` compiles `@speed-camera-nz/core`, which the app imports.

## 3. Start Metro for Expo Go

`expo-dev-client` is installed for EAS development builds, so `npx expo start`
defaults to the dev client. Force Expo Go with `--go`:

```bash
cd apps/mobile
npx expo start --go
```

If the phone is **not** on the same Wi-Fi as the computer (or LAN discovery
fails), use a tunnel:

```bash
cd apps/mobile
npx expo start --go --tunnel
```

## 4. Scan the QR code

1. Open the Camera app (or Expo Go) on the iPhone.
2. Scan the QR code printed in the terminal.
3. Expo Go should load **Speed Camera NZ**.

You can also switch the running Metro session between Expo Go and a development
build by pressing `s` in the Expo CLI terminal UI.

## Checks if it does not open

- Confirm Expo Go on the phone is the SDK 54 store build.
- Confirm Metro was started with `--go` (or `--go --tunnel`).
- After dependency upgrades, restart with `npx expo start --go --clear`.
- Bundle id `nz.speedcamera.app` is for native/EAS builds; Expo Go uses Expo’s
  own app id and does not need that bundle id to load the project.
