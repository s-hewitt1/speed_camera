-- Dev-only crowd-layer seed for local schema smoke tests (Plan A §16).
-- Static assets are nationwide from the pipeline/CDN and are NOT seeded here.

INSERT INTO devices (device_id, reputation)
VALUES ('dev-seed-device', 1.0)
ON CONFLICT (device_id) DO NOTHING;

INSERT INTO assets (type, geom, region, source, confidence, is_active)
VALUES (
    'mobile_camera',
    ST_SetSRID(ST_MakePoint(174.7633, 36.8485 * -1), 4326)::geography,
    'Auckland',
    'crowd',
    0.6,
    true
)
ON CONFLICT DO NOTHING;
