# Build log

Running state log for the Phase-1 scaffold. Scores are evidence-based.

## Iteration 4 — GitHub Pages privacy URL (2026-09-10)

Steps: Astro `site` + `base` for `https://s-hewitt1.github.io/speed_camera/`;
`PUBLIC_SITE` + store metadata point at that host; workflow
`.github/workflows/pages.yml` (`actions/deploy-pages`). One remaining human
click: Settings → Pages → GitHub Actions.

## Iteration 3 — EAS + App Store pack (2026-09-10)

Steps: completed `eas.json` (dev/preview/production/submit), `store.config.json`,
`docs/APP_STORE.md`, `PUBLIC_SITE` placeholder (`speedcamera.nz`), privacy/terms
finalize, `pnpm eas:login|init|ios:dev|submit` + `scripts/eas-first-ios.sh`.

## Iteration 2 — close remaining automated Phase-1 gaps (2026-09-10)

Steps: parsed the pipeline static artifact in `packages/core`; wired it into the
Expo app; replaced Map/Log placeholders with filterable map + on-device trip log;
made Info settings interactive; persisted onboarding; added `pnpm mobile:web` /
`web:preview`; documented done vs human-only in `docs/PHASE1_STATUS.md`.

| # | Criterion | Score | Evidence |
| --- | --- | --- | --- |
| 1 | Monorepo scaffolds & installs; core importable by app + web | 9 | `pnpm install` + `tsc` build; web/mobile import `@speed-camera-nz/core` including `parseStaticArtifact` |
| 2 | `packages/core` average-speed maths correct (multi-limit, joined-late, over) | 9 | Vitest unit tests including artifact parser + alert feed from fixture JSON |
| 3 | Replay harness passes all canned traces | 9 | `pnpm harness` 7/7 (golden, multi-limit, tunnel, parallel, over, joined-late, poor-signal) |
| 4 | Python pipeline runs end-to-end with integrity checks + artifact | 8 | `uv run scnz-pipeline` + pytest; app bundles the published JSON |
| 5 | Supabase migrations apply with PostGIS; app static-only | 8 | `validate_migrations.sh`; `LIVE_BACKEND_ENABLED=false`; no Supabase calls in app |
| 6 | Mobile app builds & boots to four tabs + onboarding | 8 | Typecheck + view-model tests (driving nearby alerts, map filters, trip stats); Astro + Expo web running; Driving/Map/Log/Info + onboarding exercised in browser |
| 7 | Config/legal/docs generated | 9 | Previous files + `docs/PHASE1_STATUS.md`, local-run scripts, environment terminals for web + mobile-web |
| 8 | No human-only action attempted; boundaries respected | 9 | No accounts/keys created; human steps listed in SETUP + PHASE1_STATUS + IOS_TESTING |

Next (human): Apple Developer + Expo/`eas init` + Settings → Pages → GitHub Actions. Next (agent, after device): MapLibre native in the EAS dev client.

## Iteration 1 — scaffold + environment

Steps: scaffolded the pnpm monorepo, built `packages/core` (average-speed engine,
map-matcher, alert logic, replay harness), the Python pipeline, the Astro web
app, the Expo mobile app, and the Supabase PostGIS migrations; configured the
Cloud Agent environment.

| # | Criterion | Score | Evidence |
| --- | --- | --- | --- |
| 1 | Monorepo scaffolds & installs; core importable by app + web | 8 | `pnpm install` + `tsc` build pass; web/mobile import `@speed-camera-nz/core` |
| 2 | `packages/core` average-speed maths correct (multi-limit, joined-late, over) | 9 | 30 Vitest unit tests pass with known-value fixtures |
| 3 | Replay harness passes all canned traces | 9 | `pnpm harness` → 7/7 (golden, multi-limit, tunnel, parallel, over, joined-late, poor-signal) |
| 4 | Python pipeline runs end-to-end with integrity checks + artifact | 8 | `uv run scnz-pipeline` publishes artifact; 14 pytest pass (halt-on-diff, soft-delete, rollback) |
| 5 | Supabase migrations apply with PostGIS; app static-only | 8 | `validate_migrations.sh` applies 3 migrations + seed on local PostGIS; app boots with flag off |
| 6 | Mobile app builds & boots to four tabs + onboarding | 7 | Typecheck + view-model tests pass; react-native-web export builds & serves (simulator not available headless) |
| 7 | Config/legal/docs generated | 8 | `app.config.ts`, `eas.json`, `PrivacyInfo.xcprivacy`, CI workflows, `.env.example`, docs + `docs/legal/` present |
| 8 | No human-only action attempted; boundaries respected | 9 | No accounts/keys created; every human step listed in `docs/SETUP.md` |
