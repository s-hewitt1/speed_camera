# Setup — essentials only (Phase 1)

Everything else in this repo is already automated. You only need the items in
the REPLACE-ME list. Device detail: `docs/IOS_TESTING.md`. Store paste:
`docs/APP_STORE.md`.

## Local (no accounts)

```bash
corepack enable && pnpm install
pnpm --filter @speed-camera-nz/core build
pnpm test && pnpm harness && pnpm eas:check
pnpm web:dev          # http://localhost:4321
pnpm mobile:web       # http://localhost:8081
```

## REPLACE-ME — you must do these

| # | You | Why | Default we already chose |
| --- | --- | --- | --- |
| 1 | Enrol **Apple Developer Program (Individual)** — US$99/yr, your Apple ID | Signing + TestFlight + App Store | Seller name = Samuel Hewitt |
| 2 | Create a free **Expo** account at https://expo.dev then `pnpm eas:login` | Cloud iOS builds | — |
| 3 | Host `apps/web` so `/privacy` and `/terms` are public | App Store requires a privacy URL | Preferred host **`speedcamera.nz`**. Free alternative: Cloudflare Pages on this repo (`pnpm --filter @speed-camera-nz/web build` → `apps/web/dist`) and use the `*.pages.dev` URL — then update `PUBLIC_SITE` in `packages/core/src/config.ts` |
| 4 | `pnpm eas:init` then `pnpm eas:ios:dev` | Link EAS + first on-device build | Bundle id `nz.speedcamera.app`. Sign in to Apple when EAS asks |
| 5 | (Submit only) Review **phone** in `apps/mobile/store.config.json` and paste listing from `docs/APP_STORE.md` | App Review contact + screenshots | Copy is already drafted |

Do **not** create Supabase / RevenueCat / Sentry for v1. Do **not** buy a domain
if you are willing to ship with a `*.pages.dev` (or similar) URL.

## One-command path after Expo + Apple exist

```bash
pnpm eas:login          # once
pnpm eas:init           # once — prints EAS_PROJECT_ID
pnpm eas:ios:dev        # development client for your iPhone
# later:
pnpm eas:ios:prod && pnpm eas:submit
```

`scripts/eas-first-ios.sh` is what `eas:ios:*` runs. It refuses to proceed
without `eas whoami` and never enrols or pays on your behalf.

## Optional later (not required to start a build)

- Custom domain `speedcamera.nz` pointed at the static web export
- `EXPO_TOKEN` / `EAS_PROJECT_ID` in GitHub Actions for CI builds
- App Review phone (`+64 …`) before Submit for Review
- CDN for pipeline artifacts / PMTiles
- Phase 2: Supabase flag flip, RevenueCat, Android Play
