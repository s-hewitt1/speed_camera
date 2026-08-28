"""Normalise + map-match staged source records into domain models (Plan A §9.3)."""

from __future__ import annotations

from .geo import bearing_deg, haversine_m, nztm_to_wgs84
from .models import Asset, AssetSource, AssetType, Corridor, Segment

_CAMERA_TYPE_MAP = {
    "Fixed Speed": AssetType.spot_camera,
    "Red Light": AssetType.red_light_camera,
    "Point-to-Point": AssetType.avg_speed_zone,
}


def weighted_limit_kmh(segments: list[Segment]) -> float:
    """s146B weighted average speed limit = total length / min legal time."""
    total_len = sum(s.length_m for s in segments)
    t_min = sum(s.length_m / (s.speed_limit_kmh / 3.6) for s in segments)
    if t_min <= 0:
        return 0.0
    return round((total_len / t_min) * 3.6, 4)


def _nearest_limit(nslr: list[dict], lng: float, lat: float, max_m: float = 250.0) -> int | None:
    best: tuple[float, int] | None = None
    for row in nslr:
        p = row["position"]
        d = haversine_m((lng, lat), (p[0], p[1]))
        if d <= max_m and (best is None or d < best[0]):
            best = (d, int(row["speed_limit_kmh"]))
    return best[1] if best else None


def transform_cameras(features: list[dict], nslr: list[dict]) -> list[Asset]:
    assets: list[Asset] = []
    for f in features:
        attrs = f["attributes"]
        raw_type = attrs["CAMERA_TYPE"]
        asset_type = _CAMERA_TYPE_MAP.get(raw_type)
        if asset_type is None:
            # Unknown upstream type: skip rather than guess (defensive ETL).
            continue
        lng = float(f["geometry"]["x"])
        lat = float(f["geometry"]["y"])
        limit = _nearest_limit(nslr, lng, lat)
        assets.append(
            Asset(
                id=f"nzta-{attrs['OBJECTID']}",
                type=asset_type,
                lng=lng,
                lat=lat,
                heading_deg=attrs.get("HEADING"),
                road_name=attrs.get("ROAD_NAME"),
                region=attrs["REGION"],
                speed_limit_kmh=limit,
                source=AssetSource.nzta,
                confidence=1.0,
                is_active=True,
            )
        )
    return assets


def transform_ev_chargers(chargers: list[dict]) -> list[Asset]:
    assets: list[Asset] = []
    for c in chargers:
        p = c["position"]
        assets.append(
            Asset(
                id=f"ev-{c['id']}",
                type=AssetType.ev_charger,
                lng=float(p[0]),
                lat=float(p[1]),
                road_name=c.get("name"),
                region=c["region"],
                attributes={"connectors": c.get("connectors", []), "kW": c.get("max_kw")},
                source=AssetSource.ev_roam,
                confidence=1.0,
            )
        )
    return assets


def transform_corridors(notices: list[dict]) -> list[Corridor]:
    corridors: list[Corridor] = []
    for n in notices:
        entry = nztm_to_wgs84(*n["entry_nztm"])
        exit_ = nztm_to_wgs84(*n["exit_nztm"])
        segments = [Segment(**s) for s in n["segments"]]
        corridors.append(
            Corridor(
                id=n["nzta_ref"].lower(),
                nzta_ref=n["nzta_ref"],
                direction_label=n["direction_label"],
                road_name=n["road_name"],
                region=n["region"],
                entry_lng=entry[0],
                entry_lat=entry[1],
                exit_lng=exit_[0],
                exit_lat=exit_[1],
                heading_deg=round(bearing_deg(entry, exit_), 1),
                segments=segments,
                total_length_m=float(n["total_length_m"]),
                weighted_limit_kmh=weighted_limit_kmh(segments),
                is_enforcing=bool(n["is_enforcing"]),
            )
        )
    return corridors
