# Getting Speed Camera NZ onto an iPhone

EAS builds iOS in the cloud. A Mac is optional. After Apple Developer + Expo
login exist, the path is:

```bash
pnpm eas:login
pnpm eas:init
pnpm eas:ios:dev
```

`scripts/eas-first-ios.sh` wraps the build. It exits early if `eas whoami` fails
and never enrols or pays on your behalf.

## Already in the repo
- Bundle id `nz.speedcamera.app`, iPhone-only, encryption exempt, privacy manifest
- `eas.json`: development (dev client), simulator, preview (ad-hoc), production (store)
- Submit stub + `store.config.json` metadata
- Icons/splash, `expo-dev-client`
- Store copy: `docs/APP_STORE.md`

## Track A — your phone (first)

1. **[YOU]** Apple Developer Program (Individual) + free Expo account.
2. **[YOU]** `pnpm eas:login` then `pnpm eas:init`.
3. **[YOU]** `eas device:create` from `apps/mobile/` (register this iPhone).
4. **[YOU]** `pnpm eas:ios:dev` — sign in to Apple when EAS asks.
5. **[YOU]** Install the build; allow the developer profile once.
6. `npx expo start --dev-client` from `apps/mobile/` and open the app.

## Track B — TestFlight

Same login + `eas:init`, then create the App Store Connect record for
`nz.speedcamera.app` (paste `docs/APP_STORE.md`), host `/privacy`, then:

```bash
pnpm eas:ios:prod
pnpm eas:submit
```

## Boundaries
EAS manages signing (remote credentials). You only sign in to Apple / Expo and
register the device. Never commit certificates or keys.
