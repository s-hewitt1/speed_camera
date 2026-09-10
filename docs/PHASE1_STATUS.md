# Phase 1 status — what's done vs what only a human can do

Last updated: 2026-09-10. This is the launch checklist for **static-only iOS v1**.
Phase 2 (live Supabase / crowd reporting / Pro IAP / Android Play) is out of scope.

## Done in the repo (no Apple account required)

| Area | Status |
| --- | --- |
| pnpm monorepo + `packages/core` average-speed engine, map-matcher, alerts, replay harness | Done — unit tests + 7/7 harness |
| Python pipeline (fixtures → versioned SQLite/JSON artifact) | Done — pytest + `scnz-pipeline` |
| Supabase/PostGIS migrations generated; app **never connects** (`LIVE_BACKEND_ENABLED=false`) | Done — local `validate_migrations.sh` |
| Astro landing + privacy/terms (static export) | Done — `pnpm web:dev` / `pnpm web:build` |
| Expo app: onboarding, Driving (demo Matakana coaching + nearby alerts), Map (static artifact + filters + offline-pack toggles), Log (on-device trips), Info (settings/privacy) | Done — typecheck + view-model tests + react-native-web preview |
| Bundled static artifact mirror (`apps/mobile/src/data/static-artifact.json`) | Done — parsed by `@speed-camera-nz/core` |
| EAS iOS profiles, icons/splash, `PrivacyInfo.xcprivacy`, CI | Done |
| Legal drafts (`docs/legal/`) | Drafts ready for you to review/host |

Local run (no secrets):

```bash
corepack enable && pnpm install
pnpm --filter @speed-camera-nz/core build
pnpm test
pnpm harness
pnpm web:dev                          # http://localhost:4321
pnpm mobile:web                       # Expo react-native-web at http://localhost:8081
# or a static web export of the app:
pnpm --filter @speed-camera-nz/mobile web:preview
cd backend/pipeline && uv sync && uv run scnz-pipeline && uv run pytest
```

Phase 1 needs **no** `.env` values to develop.

## Remaining — human only (Plan A §17)

Do these in order when you have an hour. The agent cannot create accounts, pay, or submit.

### Must-do before TestFlight / App Store

1. **Apple Developer Program (Individual)** — US$99/yr. Your personal name is the seller.
2. **Expo account** (free) at https://expo.dev — then `eas login`.
3. **Domain** to host the privacy policy / terms (App Store requires a public URL). Deploy `apps/web` to Cloudflare Pages or Vercel and point the domain at it. Replace the `privacy@example.nz` / `speedcameranz.example` placeholders.
4. **`eas init`** from `apps/mobile/` — paste `EAS_PROJECT_ID` (and optional `EXPO_OWNER`) into EAS secrets + GitHub Actions. Never commit secrets.
5. Register your iPhone (`eas device:create`) and run
   `eas build --platform ios --profile development` (sign in to Apple when EAS asks).
6. Install the build, allow the developer profile, then `npx expo start --dev-client`.
7. For testers: create the App Store Connect record for bundle id `nz.speedcamera.app`, then
   `eas build --platform ios --profile production && eas submit --platform ios --profile production`.
8. Paste store listing copy from `docs/legal/store-listing.md` (privacy nutrition: precise location).
9. Review/edit `docs/legal/privacy-policy.md` and `terms-and-disclaimer.md` before hosting.
10. Set `PRODUCT.operatorLegalName` in `packages/core/src/config.ts` if it should differ from the scaffolded name.
11. Optional: `EXPO_TOKEN` (CI), `SENTRY_DSN` (leave blank in Phase 1).

Full device runbook: **`docs/IOS_TESTING.md`**. Account/secrets list: **`docs/SETUP.md`**.

### After first install (still Phase 1, still human/CDN)

- Publish the pipeline artifact + (when generated) `nz.pmtiles` to Cloudflare R2 / GitHub Releases.
- Point `STATIC_ARTIFACT_BASE_URL` at that CDN (dev uses the bundled fixture).
- Enable the GitHub Actions `data-pull` workflow on the default branch.
- Planetiler PMTiles generation is documented in `docs/DATA_SOURCES.md` and is a CI/CDN step, not required to run the app locally.

### Explicitly not Phase 1 (do not block v1 on these)

- Supabase project / `LIVE_BACKEND_ENABLED=true` (v1.1 / Phase 2)
- RevenueCat live paywall, tip jar
- Android Play enrolment, 12 testers / 14 days
- Background location, CarPlay, crowd Report UX
- Native MapLibre SDK on device (web preview uses the artifact canvas; wire MapLibre in the EAS dev client — see `docs/ASSUMPTIONS.md`)

## Known automated gaps (honest)

- **Native MapLibre + live PMTiles** is not exercised in this Linux Cloud VM (no iOS simulator, no Planetiler JVM job). The Map tab is a real, filterable plot of the static artifact so Driving/Map/Log/Info can be demoed on web. On-device MapLibre is the first native follow-up after `eas build`.
- **expo-sqlite** is specified for production trip storage; Phase 1 web/dev persists settings + trips via `localStorage` (on-device JSON). Swap the persist adapter when you first run on a device if you want SQLite immediately.
- **react-native-skia** speedometer is deferred; the RN primitive dial is intentional for the web preview (`docs/ASSUMPTIONS.md`).
- Pipeline still reads **bundled fixtures**, not live NZTA HTTP. Live adapters are the Phase-2 swap-in.
