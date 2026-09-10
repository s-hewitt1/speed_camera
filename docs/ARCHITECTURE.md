# Architecture

## Static-only vs Live modes

Speed Camera NZ has two operating modes, gated by `LIVE_BACKEND_ENABLED`:

- **Static-only (Phase 1, default).** All data comes from a versioned artifact
  the Python pipeline publishes to a free CDN and the app mirrors into local
  SQLite. Average-speed coaching, camera alerts, the map (self-hosted PMTiles)
  and the trip log all work with **no Supabase connection and no keys present**.
- **Live (Phase 2, `true`).** Adds the crowd layer (police/mobile cameras,
  confirmations) via Supabase, merged into the same local `assets` view.

The same `assets` schema is used in Postgres (Supabase) and SQLite (device), so
the app treats every asset uniformly; only the origin differs.

## Layers

```
NZTA / Gazette / NSLR / EV-Roam / OSM
        │  (backend/pipeline, Python + uv, weekly cron)
        ▼
  versioned static artifact  ──►  free CDN  ──►  app local SQLite mirror
  (SQLite + JSON + PMTiles)
        │
        └── bundled in Phase 1 as apps/mobile/src/data/static-artifact.json


packages/core (TS)  ──►  apps/mobile (Expo)   the engine is pure & headless;
                    └─►  apps/web (Astro)      the UI is a thin renderer.
```

## The average-speed engine (`packages/core`)

- **Time-primary.** A monotonic elapsed timer is the anchor; distance comes from
  GPS map-matched to the corridor route, never integrated speed.
- Computes `t_min = Σ Lᵢ/vᵢ`, the s146B weighted limit, and
  `v_max_remaining = (L − d)/(t_min − t)`, respecting each remaining segment's cap.
- **Honest by design:** refuses to show a confident number when tracking joined
  late or GPS accuracy is too low; only reports "OVER — cannot recover" once the
  corridor is finished over the limit (you can always slow down before then).

## Map-matching (`packages/core/mapmatch.ts`)

Online projection matcher constrained by forward-progress plausibility (resists
parallel-road ambiguity) and dead-reckons through tunnel/GPS dropouts while
keeping timing intact.

## Turning on the live backend later

1. Create a Supabase project (human step).
2. Apply `backend/supabase/migrations/` (`supabase db reset`).
3. Set `SUPABASE_URL` / `SUPABASE_ANON_KEY`.
4. Set `LIVE_BACKEND_ENABLED=true` and ship an OTA (`eas update`).

See `docs/SETUP.md` → "Turning on the live backend later".
