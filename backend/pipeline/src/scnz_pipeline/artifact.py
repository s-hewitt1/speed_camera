"""Versioned static artifact export: SQLite mirror + JSON manifest + map style.

The SQLite schema mirrors the shared `assets` schema so the mobile app can
mirror it locally with no transformation (Plan A §3, §14.1).
"""

from __future__ import annotations

import hashlib
import json
import sqlite3
from datetime import UTC, datetime
from pathlib import Path

from .models import Asset, Corridor

ATTRIBUTION = "Contains data sourced from NZTA under CC BY 4.0."


def _version() -> str:
    return datetime.now(UTC).strftime("%Y.%m.%d.%H%M%S")


def _write_sqlite(path: Path, assets: list[Asset], corridors: list[Corridor]) -> None:
    if path.exists():
        path.unlink()
    conn = sqlite3.connect(path)
    try:
        conn.executescript(
            """
            CREATE TABLE assets (
                id TEXT PRIMARY KEY,
                type TEXT NOT NULL,
                lng REAL NOT NULL,
                lat REAL NOT NULL,
                heading_deg REAL,
                road_name TEXT,
                region TEXT NOT NULL,
                speed_limit_kmh INTEGER,
                attributes TEXT NOT NULL,
                source TEXT NOT NULL,
                confidence REAL NOT NULL,
                is_active INTEGER NOT NULL
            );
            CREATE INDEX idx_assets_type ON assets(type);
            CREATE INDEX idx_assets_region ON assets(region);

            CREATE TABLE avg_speed_corridors (
                id TEXT PRIMARY KEY,
                nzta_ref TEXT NOT NULL,
                direction_label TEXT NOT NULL,
                road_name TEXT NOT NULL,
                region TEXT NOT NULL,
                entry_lng REAL NOT NULL,
                entry_lat REAL NOT NULL,
                exit_lng REAL NOT NULL,
                exit_lat REAL NOT NULL,
                heading_deg REAL NOT NULL,
                segments TEXT NOT NULL,
                total_length_m REAL NOT NULL,
                weighted_limit_kmh REAL NOT NULL,
                is_enforcing INTEGER NOT NULL,
                is_active INTEGER NOT NULL
            );
            """
        )
        conn.executemany(
            "INSERT INTO assets VALUES (?,?,?,?,?,?,?,?,?,?,?,?)",
            [
                (
                    a.id,
                    a.type.value,
                    a.lng,
                    a.lat,
                    a.heading_deg,
                    a.road_name,
                    a.region,
                    a.speed_limit_kmh,
                    json.dumps(a.attributes),
                    a.source.value,
                    a.confidence,
                    int(a.is_active),
                )
                for a in assets
            ],
        )
        conn.executemany(
            "INSERT INTO avg_speed_corridors VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            [
                (
                    c.id,
                    c.nzta_ref,
                    c.direction_label,
                    c.road_name,
                    c.region,
                    c.entry_lng,
                    c.entry_lat,
                    c.exit_lng,
                    c.exit_lat,
                    c.heading_deg,
                    json.dumps([s.model_dump() for s in c.segments]),
                    c.total_length_m,
                    c.weighted_limit_kmh,
                    int(c.is_enforcing),
                    int(c.is_active),
                )
                for c in corridors
            ],
        )
        conn.commit()
    finally:
        conn.close()


def _maplibre_style(pmtiles_url: str) -> dict:
    """Minimal MapLibre style referencing self-hosted PMTiles (no paid tile key)."""
    return {
        "version": 8,
        "name": "Speed Camera NZ Basemap",
        "sources": {
            "nz-osm": {
                "type": "vector",
                "url": f"pmtiles://{pmtiles_url}",
                "attribution": "© OpenStreetMap contributors",
            }
        },
        "layers": [
            {"id": "background", "type": "background", "paint": {"background-color": "#0b1020"}},
        ],
    }


def write_artifact(
    out_dir: Path,
    assets: list[Asset],
    corridors: list[Corridor],
    version: str | None = None,
) -> dict:
    out_dir.mkdir(parents=True, exist_ok=True)
    version = version or _version()

    sqlite_path = out_dir / "speed_camera_nz.sqlite"
    _write_sqlite(sqlite_path, assets, corridors)

    assets_json = out_dir / "assets.json"
    payload = {
        "version": version,
        "attribution": ATTRIBUTION,
        "assets": [a.model_dump(mode="json") for a in assets],
        "corridors": [c.model_dump(mode="json") for c in corridors],
    }
    assets_json.write_text(json.dumps(payload, indent=2), encoding="utf-8")

    style_path = out_dir / "style.json"
    style_path.write_text(
        json.dumps(_maplibre_style("nz.pmtiles"), indent=2), encoding="utf-8"
    )

    checksum = hashlib.sha256(sqlite_path.read_bytes()).hexdigest()
    active_assets = [a for a in assets if a.is_active]
    manifest = {
        "version": version,
        "generated_at": datetime.now(UTC).isoformat(),
        "attribution": ATTRIBUTION,
        "counts": {
            "assets_total": len(assets),
            "assets_active": len(active_assets),
            "corridors": len(corridors),
            "by_type": _count_by_type(active_assets),
        },
        "sqlite_sha256": checksum,
        "files": {
            "sqlite": sqlite_path.name,
            "assets_json": assets_json.name,
            "style": style_path.name,
            # PMTiles is produced by Planetiler (Java) in CI — see docs/DATA_SOURCES.md.
            "pmtiles": "nz.pmtiles",
        },
    }
    (out_dir / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    return manifest


def _count_by_type(assets: list[Asset]) -> dict:
    out: dict[str, int] = {}
    for a in assets:
        out[a.type.value] = out.get(a.type.value, 0) + 1
    return out
