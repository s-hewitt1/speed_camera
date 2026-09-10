# Setup — human runbook (Phase 1, iOS-first)

The AI builds the repo; this lists the steps only a human can do. Cross-reference
`docs/PHASE1_STATUS.md` (done vs remaining) and `docs/project_plan/Plan B.md` for
the full go-to-market runbook.

## 0. Local development (already automated)

```bash
corepack enable
pnpm install
pnpm --filter @speed-camera-nz/core build
pnpm test
pnpm harness
pnpm web:dev          # Astro landing: http://localhost:4321
pnpm mobile:web       # Expo react-native-web: http://localhost:8081
cd backend/pipeline && uv sync && uv run scnz-pipeline && uv run pytest
```

Copy `.env.example` → `.env`. Phase 1 needs **no** secrets to run. The mobile app
loads cameras/corridors/EV POIs from the bundled pipeline artifact
(`apps/mobile/src/data/static-artifact.json`).

## 1. Accounts & purchases (human-only)
- **Apple Developer Program (Individual)** — US$99/yr. Personal name = seller.
- **Domain** for the privacy-policy URL required by the App Store listing.
- Expo/EAS account (free); paste `EXPO_TOKEN` into EAS + GitHub Actions secrets.
- Do **not** create Supabase/RevenueCat/Sentry accounts in Phase 1.

## 2. Secrets
Set these in local `.env`, EAS secrets, and GitHub Actions secrets — never commit them:
`EXPO_TOKEN`, `EAS_PROJECT_ID`, (optional) `SENTRY_DSN`.
Supabase / RevenueCat keys are Phase-2 only.

## 3. Build & submit iOS
For the full step-by-step device/TestFlight runbook (human vs agent tasks), see
**`docs/IOS_TESTING.md`**. In short:
```bash
cd apps/mobile
eas init                                          # link EAS project (sets projectId)
eas device:create                                 # register your iPhone (dev build)
eas build --platform ios --profile development    # on-device dev client
# or, for testers:
eas build --platform ios --profile production && eas submit --platform ios --profile production
```
Ship JS fixes post-launch with `eas update` (also how the v1→v1.1 flag flip ships).

## 4. Deploy web + CDN
- Deploy `apps/web` to Cloudflare Pages / Vercel (free); point your domain at it.
- Replace placeholder URLs (`privacy@example.nz`, `speedcameranz.example`) with that domain.
- Publish the pipeline's static artifact + `nz.pmtiles` to a free CDN
  (Cloudflare R2 / GitHub Releases).
- Enable the GitHub Actions data-pull cron; glance at rare "pull halted" flags.

## 5. Turning on the live backend later (Phase 2 / v1.1)
1. Create a Supabase project.
2. `supabase db reset` (applies `backend/supabase/migrations/` + `seed.sql`).
3. Set `SUPABASE_URL` / `SUPABASE_ANON_KEY`.
4. Set `LIVE_BACKEND_ENABLED=true` and `eas update`.

## Deferred to later phases
- Android: Play enrolment (US$25), ≥12 testers for 14 days, `eas build --platform android`.
- RevenueCat Pro IAP, company transfer, UK/AU expansion.
- Native MapLibre on the iOS dev client (web preview uses the static-artifact map canvas).
