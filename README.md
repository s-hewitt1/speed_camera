# Speed Camera NZ

The average-speed-zone assistant that tells you, live, the fastest **average**
speed you can still hold to stay legal through a point-to-point camera zone —
plus every fixed and red-light camera in NZ and EV chargers on a self-hosted map.

**Phase 1 = shippable static-only v1, iOS-first.** The app runs with no backend
connection (`LIVE_BACKEND_ENABLED=false`); crowd reporting and the live Supabase
layer are Phase 2. See `docs/project_plan/` for the full spec.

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
pnpm --filter @speed-camera-nz/web dev       # landing site at http://localhost:4321

# Data pipeline
cd backend/pipeline && uv sync && uv run scnz-pipeline && uv run pytest

# Supabase migrations (needs local PostGIS)
backend/supabase/scripts/validate_migrations.sh
```

## Run the mobile app

- iOS/Android: `pnpm --filter @speed-camera-nz/mobile ios` (requires Xcode / a device — see `docs/SETUP.md`).
- Web preview (headless): `pnpm --filter @speed-camera-nz/mobile web:export` then serve `apps/mobile/dist`.

## Docs

`docs/SETUP.md` (human runbook), `docs/ARCHITECTURE.md`, `docs/DATA_SOURCES.md`,
`docs/ASSUMPTIONS.md`, `docs/BUILD_LOG.md`, and legal drafts in `docs/legal/`.

MIT licensed. Contains data sourced from NZTA under CC BY 4.0.
