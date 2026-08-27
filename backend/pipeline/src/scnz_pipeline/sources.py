"""Source adapters. Phase 1 reads bundled offline fixtures (Plan A §9).

The live NZTA/Gazette/NSLR/EV-Roam HTTP adapters are a Phase-2 swap-in; the
staging shapes returned here match what those endpoints provide.
"""

from __future__ import annotations

import json
from pathlib import Path


def _load(fixtures_dir: Path, name: str) -> dict:
    with (fixtures_dir / name).open(encoding="utf-8") as fh:
        return json.load(fh)


def load_nzta_cameras(fixtures_dir: Path) -> list[dict]:
    return _load(fixtures_dir, "nzta_cameras.json")["features"]


def load_gazette_corridors(fixtures_dir: Path) -> list[dict]:
    return _load(fixtures_dir, "gazette_corridors.json")["notices"]


def load_nslr_limits(fixtures_dir: Path) -> list[dict]:
    return _load(fixtures_dir, "nslr_limits.json")["limits"]


def load_ev_roam(fixtures_dir: Path) -> list[dict]:
    return _load(fixtures_dir, "ev_roam.json")["chargers"]
