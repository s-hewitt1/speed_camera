# Data sources

All sources are open / CC-BY. Attribute NZTA in-app and on the web.

| Source | Provides | Notes |
| --- | --- | --- |
| NZTA `nzta_cameras` ArcGIS FeatureServer | Fixed / spot / red-light / point-to-point camera points | Types + locations |
| NZ Gazette point-to-point "elements" notices | Surveyed detection-point coords (NZTM2000), surveyed distance, per-segment limits, direction pairs | **Authoritative** source for `avg_speed_corridors` |
| National Speed Limit Register (NSLR) | Posted limits | Attached to camera points by nearest road |
| NZTA EV Roam API | EV charger POIs + connectors | |
| OpenStreetMap (via Planetiler) | NZ basemap → PMTiles | Self-hosted, no paid tile key |

Fuel stations are out of MVP (no reliable free NZ source); the type is reserved.

## Phase-1 offline fixtures

`backend/pipeline/fixtures/` contains representative records for each source so
the pipeline runs reproducibly with no network. The Gazette fixture stores
endpoints in **NZTM2000 (EPSG:2193)** to exercise the coordinate transform; the
pipeline converts them to WGS84 and validates they land inside NZ bounds.

The live HTTP source adapters are a Phase-2 swap-in behind `sources.py`.

The Expo app bundles a copy of `backend/pipeline/artifacts/assets.json` at
`apps/mobile/src/data/static-artifact.json` so Driving/Map work offline with no
CDN. After changing fixtures, re-run the pipeline and copy the JSON across.

## Defensive ETL (`backend/pipeline`)

1. Fetch each source into staging.
2. Validate: schema, NZ bounds, allowed enums, non-null geometry, NZTM→WGS84 sanity.
3. Map-match camera points, pair avg-speed endpoints, compute the weighted limit.
4. Diff vs the last good snapshot — **halt if > 5%** of assets disappear/move.
5. Soft-delete only (`is_active=false`), never hard-delete.
6. Retain every snapshot for rollback.
7. Export the versioned SQLite/JSON artifact (+ MapLibre style, PMTiles metadata).

## PMTiles generation (Planetiler)

The NZ vector basemap is generated from an OSM extract with
[Planetiler](https://github.com/onthegomap/planetiler) (Java) in CI and published
alongside the static artifact. A `style.json` referencing `pmtiles://nz.pmtiles`
is emitted by the pipeline. Planetiler runs in GitHub Actions rather than in the
Cloud Agent dev VM (no JVM/OSM extract required for day-to-day development).
