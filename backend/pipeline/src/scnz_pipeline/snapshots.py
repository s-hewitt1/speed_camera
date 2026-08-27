"""Every run is snapshotted for rollback (Plan A §9.6)."""

from __future__ import annotations

import json
from pathlib import Path

from .models import Asset, Corridor


def save_snapshot(
    snapshots_dir: Path,
    version: str,
    assets: list[Asset],
    corridors: list[Corridor],
) -> Path:
    snapshots_dir.mkdir(parents=True, exist_ok=True)
    snap = snapshots_dir / f"{version}.json"
    snap.write_text(
        json.dumps(
            {
                "version": version,
                "assets": [a.model_dump(mode="json") for a in assets],
                "corridors": [c.model_dump(mode="json") for c in corridors],
            },
            indent=2,
        ),
        encoding="utf-8",
    )
    return snap


def list_snapshots(snapshots_dir: Path) -> list[Path]:
    if not snapshots_dir.exists():
        return []
    return sorted(snapshots_dir.glob("*.json"))


def load_latest_snapshot(snapshots_dir: Path) -> dict | None:
    snaps = list_snapshots(snapshots_dir)
    if not snaps:
        return None
    with snaps[-1].open(encoding="utf-8") as fh:
        return json.load(fh)
