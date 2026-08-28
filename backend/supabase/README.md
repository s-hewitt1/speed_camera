# Speed Camera NZ — Supabase (live layer)

Generated in Phase 1, **activated in Phase 2**. The Phase-1 app runs static-only
and never connects here (`LIVE_BACKEND_ENABLED=false`).

## Migrations
- `0001_init_postgis.sql` — PostGIS extensions, enums, `assets`, `avg_speed_corridors`.
- `0002_crowd_layer.sql` — `devices`, `reports`, time-decay helper (crowd layer).
- `0003_rls.sql` — Row Level Security (targets Supabase `auth.uid()`, with a shim for vanilla Postgres).

## Apply locally

With the Supabase CLI (Phase 2):

```bash
supabase start          # boots Postgres + PostGIS
supabase db reset       # applies migrations/ + seed.sql
```

Without the CLI, against any PostgreSQL 15+ with PostGIS (used for CI validation):

```bash
./scripts/validate_migrations.sh
```

Turning on the live backend is documented in `docs/SETUP.md` ("Turning on the live backend later").
