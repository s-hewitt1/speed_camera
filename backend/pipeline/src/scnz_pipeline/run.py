"""Pipeline orchestrator + CLI entry point (Plan A §9)."""

from __future__ import annotations

import argparse
import sys
from dataclasses import dataclass, field
from pathlib import Path

from .artifact import write_artifact
from .diff import compute_diff, reconcile_soft_deletes
from .models import Asset, Corridor
from .snapshots import load_latest_snapshot, save_snapshot
from .sources import (
    load_ev_roam,
    load_gazette_corridors,
    load_nslr_limits,
    load_nzta_cameras,
)
from .transform import transform_cameras, transform_corridors, transform_ev_chargers
from .validate import validate_assets, validate_corridors

_PIPELINE_ROOT = Path(__file__).resolve().parents[2]


@dataclass
class RunReport:
    ok: bool
    halted: bool
    manifest: dict | None = None
    validation_errors: list[str] = field(default_factory=list)
    diff_reasons: list[str] = field(default_factory=list)
    messages: list[str] = field(default_factory=list)


def run_pipeline(
    fixtures_dir: Path,
    out_dir: Path,
    snapshots_dir: Path,
    force: bool = False,
    version: str | None = None,
) -> RunReport:
    report = RunReport(ok=False, halted=False)

    # 1. Fetch → staging (offline fixtures in Phase 1).
    cameras_raw = load_nzta_cameras(fixtures_dir)
    corridors_raw = load_gazette_corridors(fixtures_dir)
    nslr_raw = load_nslr_limits(fixtures_dir)
    ev_raw = load_ev_roam(fixtures_dir)

    # 2/3. Transform + map-match.
    assets: list[Asset] = [
        *transform_cameras(cameras_raw, nslr_raw),
        *transform_ev_chargers(ev_raw),
    ]
    corridors: list[Corridor] = transform_corridors(corridors_raw)

    # 2. Validate (defensive ETL — halt on integrity errors).
    errors = validate_assets(assets) + validate_corridors(corridors)
    if errors:
        report.validation_errors = errors
        report.messages.append(f"Validation failed with {len(errors)} error(s).")
        return report

    # 4. Diff vs last good snapshot.
    previous = load_latest_snapshot(snapshots_dir)
    prev_assets = previous["assets"] if previous else None
    diff = compute_diff(prev_assets, assets)
    report.diff_reasons = diff.reasons
    report.messages.append(
        f"Diff: {diff.disappeared} disappeared, {diff.moved} moved "
        f"({diff.changed_pct:.1%} of {diff.previous_active})."
    )
    if diff.halt and not force:
        report.halted = True
        report.messages.append("HALTED: refusing to publish a suspicious pull. Use --force to override.")
        return report

    # 5. Soft-delete reconciliation (never hard-delete).
    merged_assets = reconcile_soft_deletes(prev_assets, assets)

    # 6/8. Export versioned artifact.
    manifest = write_artifact(out_dir, merged_assets, corridors, version=version)
    report.manifest = manifest

    # 6. Retain snapshot for rollback.
    save_snapshot(snapshots_dir, manifest["version"], merged_assets, corridors)

    report.ok = True
    report.messages.append(
        f"Published version {manifest['version']}: "
        f"{manifest['counts']['assets_active']} active assets, "
        f"{manifest['counts']['corridors']} corridors."
    )
    return report


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Speed Camera NZ data pipeline")
    parser.add_argument("--fixtures-dir", type=Path, default=_PIPELINE_ROOT / "fixtures")
    parser.add_argument("--out-dir", type=Path, default=_PIPELINE_ROOT / "artifacts")
    parser.add_argument("--snapshots-dir", type=Path, default=_PIPELINE_ROOT / "snapshots")
    parser.add_argument("--force", action="store_true", help="publish even if the diff halts")
    parser.add_argument("--version", default=None)
    args = parser.parse_args(argv)

    report = run_pipeline(
        fixtures_dir=args.fixtures_dir,
        out_dir=args.out_dir,
        snapshots_dir=args.snapshots_dir,
        force=args.force,
        version=args.version,
    )

    print("=== Speed Camera NZ pipeline run ===")
    for msg in report.messages:
        print(f"  {msg}")
    for err in report.validation_errors:
        print(f"  ! {err}")
    if report.manifest:
        print(f"  by_type: {report.manifest['counts']['by_type']}")

    if report.validation_errors or report.halted:
        return 2
    return 0 if report.ok else 1


if __name__ == "__main__":
    sys.exit(main())
