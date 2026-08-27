import json
import shutil
import sqlite3
from pathlib import Path

from scnz_pipeline.run import run_pipeline


def test_full_run_produces_versioned_artifact(tmp_path, fixtures_dir):
    out = tmp_path / "artifacts"
    snaps = tmp_path / "snapshots"
    report = run_pipeline(fixtures_dir, out, snaps, version="test.1")

    assert report.ok is True
    assert report.halted is False
    assert (out / "speed_camera_nz.sqlite").exists()
    assert (out / "assets.json").exists()
    assert (out / "manifest.json").exists()
    assert (out / "style.json").exists()

    manifest = json.loads((out / "manifest.json").read_text())
    assert manifest["version"] == "test.1"
    assert manifest["counts"]["corridors"] == 2
    assert "avg_speed_zone" in manifest["counts"]["by_type"]
    assert manifest["attribution"].startswith("Contains data sourced from NZTA")

    # SQLite mirror holds the golden corridor with the correct weighted limit.
    conn = sqlite3.connect(out / "speed_camera_nz.sqlite")
    row = conn.execute(
        "SELECT total_length_m, weighted_limit_kmh FROM avg_speed_corridors WHERE nzta_ref='E000001'"
    ).fetchone()
    conn.close()
    assert row == (4889.0, 80.0)


def test_second_identical_run_does_not_halt(tmp_path, fixtures_dir):
    out = tmp_path / "artifacts"
    snaps = tmp_path / "snapshots"
    run_pipeline(fixtures_dir, out, snaps, version="v1")
    report = run_pipeline(fixtures_dir, out, snaps, version="v2")
    assert report.ok is True
    assert report.halted is False


def test_corrupt_pull_halts_and_does_not_publish(tmp_path, fixtures_dir):
    out = tmp_path / "artifacts"
    snaps = tmp_path / "snapshots"
    # Establish a good baseline snapshot.
    run_pipeline(fixtures_dir, out, snaps, version="baseline")

    # Craft a corrupt pull: only one camera survives.
    corrupt = tmp_path / "fixtures"
    corrupt.mkdir()
    for name in ("gazette_corridors.json", "nslr_limits.json", "ev_roam.json"):
        shutil.copy(fixtures_dir / name, corrupt / name)
    cameras = json.loads((fixtures_dir / "nzta_cameras.json").read_text())
    cameras["features"] = cameras["features"][:1]
    (corrupt / "nzta_cameras.json").write_text(json.dumps(cameras))

    report = run_pipeline(corrupt, out, snaps, version="corrupt")
    assert report.halted is True
    assert report.ok is False
    assert any("disappeared" in r for r in report.diff_reasons)
    # The corrupt version was not published.
    manifest = json.loads((out / "manifest.json").read_text())
    assert manifest["version"] == "baseline"


def test_snapshot_rollback_available(tmp_path, fixtures_dir):
    out = tmp_path / "artifacts"
    snaps = tmp_path / "snapshots"
    run_pipeline(fixtures_dir, out, snaps, version="v1")
    run_pipeline(fixtures_dir, out, snaps, version="v2")
    files = sorted(Path(snaps).glob("*.json"))
    assert [f.stem for f in files] == ["v1", "v2"]
