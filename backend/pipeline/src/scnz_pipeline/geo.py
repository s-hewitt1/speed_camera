"""Coordinate transforms and NZ bounds checks."""

from __future__ import annotations

import math
from functools import lru_cache

from pyproj import Transformer

# Mainland NZ + offshore margin (Chathams excluded on purpose).
NZ_LNG_MIN, NZ_LNG_MAX = 166.0, 179.5
NZ_LAT_MIN, NZ_LAT_MAX = -47.5, -34.0


@lru_cache(maxsize=1)
def _nztm_to_wgs84() -> Transformer:
    # EPSG:2193 = NZTM2000, EPSG:4326 = WGS84. always_xy → (easting, northing) / (lng, lat).
    return Transformer.from_crs("EPSG:2193", "EPSG:4326", always_xy=True)


def nztm_to_wgs84(easting: float, northing: float) -> tuple[float, float]:
    """Transform NZTM2000 (E, N) metres to WGS84 (lng, lat) degrees."""
    lng, lat = _nztm_to_wgs84().transform(easting, northing)
    return (round(lng, 7), round(lat, 7))


def in_nz_bounds(lng: float, lat: float) -> bool:
    return NZ_LNG_MIN <= lng <= NZ_LNG_MAX and NZ_LAT_MIN <= lat <= NZ_LAT_MAX


def haversine_m(a: tuple[float, float], b: tuple[float, float]) -> float:
    """Great-circle distance between two (lng, lat) points, metres."""
    r = 6_371_008.8
    lng1, lat1 = a
    lng2, lat2 = b
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    s = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlng / 2) ** 2
    )
    return 2 * r * math.asin(min(1.0, math.sqrt(s)))


def bearing_deg(a: tuple[float, float], b: tuple[float, float]) -> float:
    """Initial bearing from a to b in degrees [0, 360)."""
    lng1, lat1 = map(math.radians, (a[0], a[1]))
    lng2, lat2 = map(math.radians, (b[0], b[1]))
    y = math.sin(lng2 - lng1) * math.cos(lat2)
    x = math.cos(lat1) * math.sin(lat2) - math.sin(lat1) * math.cos(lat2) * math.cos(lng2 - lng1)
    return (math.degrees(math.atan2(y, x)) + 360) % 360
