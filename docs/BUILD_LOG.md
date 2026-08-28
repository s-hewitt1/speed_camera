# Build log

Running state log for the Phase-1 scaffold. Scores are evidence-based.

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

Next: exercise the mobile app on a real iOS simulator/device; add Skia gauge;
wire live source adapters (Phase 2).
