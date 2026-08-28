"""Defensive validation of normalised records (Plan A §9.2)."""

from __future__ import annotations

from .models import Asset, Corridor


def validate_assets(assets: list[Asset]) -> list[str]:
    errors: list[str] = []
    for a in assets:
        if not a.in_bounds():
            errors.append(f"{a.id}: position out of NZ bounds ({a.lng}, {a.lat})")
        if a.heading_deg is not None and not (0 <= a.heading_deg <= 360):
            errors.append(f"{a.id}: heading {a.heading_deg} out of range")
        if a.speed_limit_kmh is not None and not (5 <= a.speed_limit_kmh <= 120):
            errors.append(f"{a.id}: implausible speed limit {a.speed_limit_kmh}")
    return errors


def validate_corridors(corridors: list[Corridor]) -> list[str]:
    """Includes the NZTM2000 → WGS84 transform-sanity check."""
    errors: list[str] = []
    for c in corridors:
        for lng, lat, label in (
            (c.entry_lng, c.entry_lat, "entry"),
            (c.exit_lng, c.exit_lat, "exit"),
        ):
            if not (166.0 <= lng <= 179.5 and -47.5 <= lat <= -34.0):
                errors.append(f"{c.id}: {label} transform outside NZ ({lng}, {lat})")
        if not c.segments:
            errors.append(f"{c.id}: no segments")
        if c.weighted_limit_kmh <= 0:
            errors.append(f"{c.id}: non-positive weighted limit")
        seg_len = sum(s.length_m for s in c.segments)
        if abs(seg_len - c.total_length_m) > max(5.0, 0.02 * c.total_length_m):
            errors.append(
                f"{c.id}: segment length {seg_len} disagrees with surveyed "
                f"total {c.total_length_m}"
            )
    return errors
