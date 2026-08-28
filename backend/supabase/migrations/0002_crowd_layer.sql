-- Crowd/dynamic layer (Plan A §3.3–3.4, §6). Phase 2 activation; schema only in Phase 1.

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'report_type') THEN
        CREATE TYPE report_type AS ENUM (
            'create', 'confirm_present', 'confirm_gone', 'wrong_location'
        );
    END IF;
END$$;

CREATE TABLE IF NOT EXISTS devices (
    device_id   text PRIMARY KEY,
    reputation  double precision NOT NULL DEFAULT 1.0,
    user_id     uuid,
    created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reports (
    id             uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    asset_id       uuid REFERENCES assets(id) ON DELETE SET NULL,
    device_id      text REFERENCES devices(device_id) ON DELETE SET NULL,
    report_type    report_type NOT NULL,
    geom_raw       geography(Point, 4326) NOT NULL,
    geom_corrected geography(Point, 4326),
    heading_deg    double precision,
    weight         double precision NOT NULL DEFAULT 1.0,
    created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reports_asset ON reports (asset_id);
CREATE INDEX IF NOT EXISTS idx_reports_geom ON reports USING gist (geom_raw);

-- Time-decay helper for dynamic assets (Plan A §6). Confidence decays toward 0
-- as an asset ages past its verification, floored at 0.
CREATE OR REPLACE FUNCTION decay_confidence(
    base double precision,
    last_verified timestamptz,
    half_life_minutes double precision DEFAULT 60
) RETURNS double precision
LANGUAGE sql IMMUTABLE AS $$
    SELECT greatest(
        0,
        base * power(
            0.5,
            EXTRACT(EPOCH FROM (now() - last_verified)) / (half_life_minutes * 60)
        )
    );
$$;
