/**
 * Shared domain types. The `assets` shape is deliberately generic so a speed
 * camera, red-light camera and EV charger are all typed assets (Plan A §3).
 */

export type LngLat = readonly [number, number];

export type AssetType =
  | "avg_speed_zone"
  | "spot_camera"
  | "red_light_camera"
  | "mobile_camera"
  | "police"
  | "hazard"
  | "ev_charger"
  | "fuel_station"; // reserved, no MVP data

export type AssetSource = "nzta" | "gazette" | "nslr" | "ev_roam" | "crowd";

export interface Asset {
  id: string;
  type: AssetType;
  /** [lng, lat] WGS84. */
  position: LngLat;
  /** Carriageway direction in degrees; null = both/omni. */
  headingDeg: number | null;
  roadName: string | null;
  region: string;
  speedLimitKmh: number | null;
  attributes: Record<string, unknown>;
  source: AssetSource;
  confidence: number;
  isActive: boolean;
}

/** One posted-limit segment of an average-speed corridor. */
export interface CorridorSegment {
  lengthM: number;
  speedLimitKmh: number;
}

/** Directional average-speed corridor (Plan A §3.2). */
export interface Corridor {
  id: string;
  nztaRef: string;
  directionLabel: string;
  /** Surveyed detection points. */
  entry: LngLat;
  exit: LngLat;
  /** Ordered surveyed segments. */
  segments: CorridorSegment[];
  /** Authoritative surveyed distance. May differ slightly from Σ segment length. */
  totalLengthM: number;
  /** Precomputed s146B weighted average speed limit. */
  weightedLimitKmh: number;
  isEnforcing: boolean;
}

export type SignalQuality = "good" | "fair" | "poor" | "unusable";

/** A single positioning sample fed to the engine. */
export interface TrackSample {
  /** Monotonic elapsed seconds since the timer started (NOT wall clock). */
  tSec: number;
  /** Distance travelled along the map-matched corridor route, metres. */
  distanceM: number;
  /** Instantaneous GPS speed (display only), m/s. */
  speedMps: number;
  /** Reported horizontal accuracy, metres. */
  horizontalAccuracyM: number;
}

export type AvgSpeedStatus =
  | "LEGAL"
  | "EASE_OFF"
  | "OVER_CANNOT_RECOVER"
  | "UNAVAILABLE";

export interface AvgSpeedResult {
  status: AvgSpeedStatus;
  /** Current average since entry, km/h (null when unavailable). */
  avgSpeedKmh: number | null;
  /** Max average you can still hold to stay legal, km/h (null when unavailable/over). */
  maxAvgRemainingKmh: number | null;
  /** The target the UI should coach toward, km/h. */
  targetKmh: number | null;
  /** Posted limit at the current position, km/h. */
  currentLimitKmh: number | null;
  /** Effective buffer applied (base + signal widening), km/h. */
  effectiveBufferKmh: number;
  signal: SignalQuality;
  distanceRemainingM: number;
  /** True when GPS confidence is too low to show a confident number. */
  lowConfidence: boolean;
  /** Human-readable honesty message, if any. */
  message: string | null;
}
