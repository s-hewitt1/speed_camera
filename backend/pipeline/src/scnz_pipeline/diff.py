"""Snapshot diffing + soft-delete reconciliation (Plan A §9.4–9.6)."""

from __future__ import annotations

from dataclasses import dataclass

from .geo import haversine_m
from .models import Asset

HALT_THRESHOLD = 0.05  # >5% of assets disappearing/moving halts the run.
MOVE_THRESHOLD_M = 50.0


@dataclass
class DiffReport:
    previous_active: int
    disappeared: int
    moved: int
    changed_pct: float
    halt: bool
    reasons: list[str]


def reconcile_soft_deletes(
    previous: list[dict] | None,
    current: list[Asset],
) -> list[Asset]:
    """Carry forward assets missing upstream as is_active=False (never hard-delete)."""
    if not previous:
        return current
    current_ids = {a.id for a in current}
    merged = list(current)
    for row in previous:
        if row["id"] not in current_ids and row.get("is_active", True):
            revived = Asset.model_validate(row)
            revived.is_active = False
            merged.append(revived)
    return merged


def compute_diff(previous: list[dict] | None, current: list[Asset]) -> DiffReport:
    if not previous:
        return DiffReport(0, 0, 0, 0.0, halt=False, reasons=["no previous snapshot"])

    prev_active = [r for r in previous if r.get("is_active", True)]
    prev_by_id = {r["id"]: r for r in prev_active}
    cur_by_id = {a.id: a for a in current if a.is_active}

    disappeared = [i for i in prev_by_id if i not in cur_by_id]
    moved = []
    for i, r in prev_by_id.items():
        cur = cur_by_id.get(i)
        if cur is None:
            continue
        if haversine_m((r["lng"], r["lat"]), (cur.lng, cur.lat)) > MOVE_THRESHOLD_M:
            moved.append(i)

    denom = max(1, len(prev_active))
    changed_pct = (len(disappeared) + len(moved)) / denom
    halt = changed_pct > HALT_THRESHOLD
    reasons: list[str] = []
    if halt:
        reasons.append(
            f"{changed_pct:.1%} of assets disappeared/moved (> {HALT_THRESHOLD:.0%}); "
            "possible corrupt upstream pull"
        )
    return DiffReport(
        previous_active=len(prev_active),
        disappeared=len(disappeared),
        moved=len(moved),
        changed_pct=changed_pct,
        halt=halt,
        reasons=reasons,
    )
