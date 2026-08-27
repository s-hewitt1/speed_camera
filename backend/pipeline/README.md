# Speed Camera NZ — data pipeline

Python 3.12 + [uv](https://docs.astral.sh/uv/). Defensive ETL that ingests the
NZTA camera FeatureServer, NZ Gazette point-to-point corridors, the National
Speed Limit Register (NSLR) and NZTA EV Roam chargers, validates them, diffs
against the last good snapshot, and exports a versioned static artifact
(SQLite + JSON) that the mobile app mirrors locally.

Phase 1 runs entirely from bundled offline fixtures (`fixtures/`) so it is
reproducible with no network access. Swapping in the live source adapters is a
Phase-2 concern; see `docs/DATA_SOURCES.md`.

## Commands

```bash
uv sync                # install deps into .venv
uv run scnz-pipeline   # run the full ETL → artifacts/
uv run pytest          # run the test suite
uv run ruff check .    # lint
```

Outputs land in `artifacts/` (git-ignored) and every run is retained under
`snapshots/` for rollback.
