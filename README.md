# Speed Camera NZ

The average-speed-zone assistant that tells you, live, the fastest **average**
speed you can still hold to stay legal through a point-to-point camera zone —
plus every fixed and red-light camera in NZ and EV chargers on a self-hosted map.

**Phase 1 = shippable static-only v1, iOS-first.** The app runs with no backend
connection (`LIVE_BACKEND_ENABLED=false`); crowd reporting and the live Supabase
layer are Phase 2. See `docs/project_plan/` for the full spec and
`docs/PHASE1_STATUS.md` for **done vs human-only** launch steps.

## Monorepo layout

| Path | What | Stack |
| --- | --- | --- |
| `packages/core` | Average-speed engine, map-matcher, alert logic, replay harness | TypeScript |
| `apps/mobile` | Expo app (Driving · Map · Log · Info + onboarding) | Expo + React Native |
| `apps/web` | Landing + privacy/terms (static export) | Astro |
| `backend/pipeline` | Defensive ETL → versioned static artifact (SQLite/JSON) | Python 3.12 + uv |
| `backend/supabase` | PostGIS migrations for the Phase-2 live layer | SQL |

`packages/core` is a headless, unit-tested package imported by **both** the app
and the web build.

## Prerequisites

- Node 22 + pnpm 10 (via corepack)
- Python 3.12 + [uv](https://docs.astral.sh/uv/)
- (Optional) PostgreSQL 15+ with PostGIS, to validate the Supabase migrations

## Quick start

```bash
# JS/TS workspace
corepack enable
pnpm install
pnpm --filter @speed-camera-nz/core build   # build shared core first
pnpm test                                    # core + mobile view-model tests
pnpm --filter @speed-camera-nz/core harness  # replay harness (canned GPS traces)
pnpm web:dev                                 # landing site at http://localhost:4321
pnpm mobile:web                              # Expo app (react-native-web) at http://localhost:8081

# Data pipeline
cd backend/pipeline && uv sync && uv run scnz-pipeline && uv run pytest

# Supabase migrations (needs local PostGIS)
backend/supabase/scripts/validate_migrations.sh
```

Copy `.env.example` → `.env` if you like. Phase 1 needs **no** secrets to run.

## Run the mobile app

The Expo app is on **SDK 54** so it can open in the App Store version of Expo Go.

| How | Command | When |
| --- | --- | --- |
| Expo Go on a physical iPhone | `pnpm install && pnpm build` then `cd apps/mobile && npx expo start --go` (add `--tunnel` if not on the same Wi-Fi), then scan the QR code | Free, no Apple Developer account — `docs/EXPO_GO.md` |
| Web preview (this repo / Cloud Agent) | `pnpm mobile:web` | Driving/Map/Log/Info in a browser |
| Static web export | `pnpm --filter @speed-camera-nz/mobile web:preview` | Headless smoke of the Metro export |
| iOS device / TestFlight | `pnpm eas:login && pnpm eas:init && pnpm eas:ios:dev` | Needs Apple Developer + Expo login — `docs/SETUP.md` |

`expo-dev-client` stays installed for EAS development builds, so pass `--go`
when you want Expo Go. iOS/Android simulators: `pnpm --filter @speed-camera-nz/mobile ios` (Xcode / a device).

## Docs

| File | What |
| --- | --- |
| `docs/SETUP.md` | **Start here** — REPLACE-ME essentials + `pnpm eas:*` |
| `docs/EXPO_GO.md` | Open the app on an iPhone with Expo Go (SDK 54) |
| `docs/APP_STORE.md` | App Store Connect listing, privacy nutrition, screenshots |
| `docs/PHASE1_STATUS.md` | Done vs remaining |
| `docs/IOS_TESTING.md` | Device / TestFlight track |
| `docs/ARCHITECTURE.md` | Static-only vs live modes |
| `docs/DATA_SOURCES.md` | NZTA / Gazette / PMTiles |
| `docs/ASSUMPTIONS.md` | Scaffold decisions |
| `docs/BUILD_LOG.md` | Loop-agent evidence log |
| `docs/legal/` | Privacy, terms, store listing drafts |

MIT licensed. Contains data sourced from NZTA under CC BY 4.0.
