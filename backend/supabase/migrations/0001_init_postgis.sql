-- Speed Camera NZ — base schema (live layer). Generated in Phase 1 but the app
-- runs static-only and never connects to this until Phase 2 (Plan A §14.1a).
-- Vanilla PostGIS compatible so it can be validated outside Supabase.

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'asset_type') THEN
        CREATE TYPE asset_type AS ENUM (
            'avg_speed_zone', 'spot_camera', 'red_light_camera',
            'mobile_camera', 'police', 'hazard', 'ev_charger', 'fuel_station'
        );
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'asset_source') THEN
        CREATE TYPE asset_source AS ENUM ('nzta', 'gazette', 'nslr', 'ev_roam', 'crowd');
    END IF;
END$$;

-- Generic assets (Plan A §3.1). Same shape as the app's local SQLite mirror.
CREATE TABLE IF NOT EXISTS assets (
    id             uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    type           asset_type NOT NULL,
    geom           geography(Point, 4326) NOT NULL,
    heading_deg    double precision,
    road_name      text,
    region         text NOT NULL,
    speed_limit_kmh integer,
    attributes     jsonb NOT NULL DEFAULT '{}'::jsonb,
    source         asset_source NOT NULL,
    confidence     double precision NOT NULL DEFAULT 1.0 CHECK (confidence BETWEEN 0 AND 1),
    is_active      boolean NOT NULL DEFAULT true,
    first_seen     timestamptz NOT NULL DEFAULT now(),
    last_verified  timestamptz,
    expires_at     timestamptz,
    created_by     uuid
);

CREATE INDEX IF NOT EXISTS idx_assets_geom ON assets USING gist (geom);
CREATE INDEX IF NOT EXISTS idx_assets_type ON assets (type);
CREATE INDEX IF NOT EXISTS idx_assets_region ON assets (region);

-- Average-speed corridors (Plan A §3.2).
CREATE TABLE IF NOT EXISTS avg_speed_corridors (
    id                uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    nzta_ref          text NOT NULL,
    entry_geom        geography(Point, 4326) NOT NULL,
    exit_geom         geography(Point, 4326) NOT NULL,
    direction_label   text NOT NULL,
    route_geom        geography(LineString, 4326),
    segments          jsonb NOT NULL,
    total_length_m    double precision NOT NULL,
    weighted_limit_kmh double precision NOT NULL,
    is_enforcing      boolean NOT NULL DEFAULT true,
    is_active         boolean NOT NULL DEFAULT true
);

CREATE INDEX IF NOT EXISTS idx_corridors_entry ON avg_speed_corridors USING gist (entry_geom);
CREATE UNIQUE INDEX IF NOT EXISTS idx_corridors_ref ON avg_speed_corridors (nzta_ref, direction_label);
