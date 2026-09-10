# Setup — essentials only (Phase 1)

Everything else in this repo is already automated. You only need the items in
the list below. Device detail: `docs/IOS_TESTING.md`. Store paste:
`docs/APP_STORE.md`.

## Local (no accounts)

```bash
corepack enable && pnpm install
pnpm --filter @speed-camera-nz/core build
pnpm test && pnpm harness && pnpm eas:check
pnpm web:dev          # http://localhost:4321/speed_camera/
pnpm mobile:web       # http://localhost:8081
```

Local web uses the GitHub Pages base path. Open
`http://localhost:4321/speed_camera/` (not the server root).

## REPLACE-ME — you must do these

| # | You | Why | Already chosen |
| --- | --- | --- | --- |
| 1 | Enrol **Apple Developer Program (Individual)** — US$99/yr, your Apple ID | Signing + TestFlight + App Store | Seller name = Samuel Hewitt |
| 2 | Create a free **Expo** account at https://expo.dev then `pnpm eas:login` | Cloud iOS builds | — |
| 3 | **One GitHub click if the Pages workflow cannot enable itself:** repo **Settings → Pages → Source = GitHub Actions** | Publishes `apps/web` so the privacy URL is live | Privacy URL: `https://s-hewitt1.github.io/speed_camera/privacy/` |
| 4 | `pnpm eas:init` then `pnpm eas:ios:dev` | Link EAS + first on-device build | Bundle id `nz.speedcamera.app`. Sign in to Apple when EAS asks |
| 5 | (Submit only) Review **phone** in `apps/mobile/store.config.json` and paste listing from `docs/APP_STORE.md` | App Review contact + screenshots | Copy is already drafted |

`.github/workflows/pages.yml` requests Pages enablement on deploy. This agent
cannot flip Settings from here. If the workflow still errors with “Pages
site … Not Found”, do that one Settings click. Until Pages is on, App Store
review cannot load the privacy URL.

Do **not** create Supabase / RevenueCat / Sentry for v1. Do **not** buy a
domain for v1 — GitHub Pages is the working public host.

## One-command path after Expo + Apple exist

```bash
pnpm eas:login          # once
pnpm eas:init           # once — prints EAS_PROJECT_ID
pnpm eas:ios:dev        # development client for your iPhone
# later:
pnpm eas:ios:prod && pnpm eas:submit
```

## Optional later

- Custom domain `speedcamera.nz` in front of the same static export (then update
  `PUBLIC_SITE` in `packages/core/src/config.ts`)
- `EXPO_TOKEN` / `EAS_PROJECT_ID` in GitHub Actions for CI iOS builds
- App Review phone (`+64 …`) before Submit for Review
- CDN for pipeline artifacts / PMTiles
- Phase 2: Supabase flag flip, RevenueCat, Android Play
