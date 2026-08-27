"""Normalised domain models. Mirrors the shared TS `assets` schema (Plan A §3)."""

from __future__ import annotations

from enum import Enum

from pydantic import BaseModel, Field, field_validator

from .geo import in_nz_bounds


class AssetType(str, Enum):
    avg_speed_zone = "avg_speed_zone"
    spot_camera = "spot_camera"
    red_light_camera = "red_light_camera"
    mobile_camera = "mobile_camera"
    police = "police"
    hazard = "hazard"
    ev_charger = "ev_charger"
    fuel_station = "fuel_station"


class AssetSource(str, Enum):
    nzta = "nzta"
    gazette = "gazette"
    nslr = "nslr"
    ev_roam = "ev_roam"
    crowd = "crowd"


class Asset(BaseModel):
    id: str
    type: AssetType
    lng: float
    lat: float
    heading_deg: float | None = None
    road_name: str | None = None
    region: str
    speed_limit_kmh: int | None = None
    attributes: dict = Field(default_factory=dict)
    source: AssetSource
    confidence: float = 1.0
    is_active: bool = True

    @field_validator("confidence")
    @classmethod
    def _confidence_range(cls, v: float) -> float:
        if not 0.0 <= v <= 1.0:
            raise ValueError("confidence must be in [0, 1]")
        return v

    def in_bounds(self) -> bool:
        return in_nz_bounds(self.lng, self.lat)


class Segment(BaseModel):
    length_m: float
    speed_limit_kmh: int


class Corridor(BaseModel):
    id: str
    nzta_ref: str
    direction_label: str
    road_name: str
    region: str
    entry_lng: float
    entry_lat: float
    exit_lng: float
    exit_lat: float
    heading_deg: float
    segments: list[Segment]
    total_length_m: float
    weighted_limit_kmh: float
    is_enforcing: bool
    source: AssetSource = AssetSource.gazette
    is_active: bool = True
