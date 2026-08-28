import type { LngLat } from "./types.js";
import { haversineM } from "./geo.js";

export interface Projection {
  /** Distance from the polyline start to the projected point, metres. */
  distanceAlongM: number;
  /** Perpendicular distance from the GPS point to the route, metres. */
  crossTrackM: number;
  /** 0..1 confidence; degrades as cross-track distance grows vs accuracy. */
  confidence: number;
}

/** Cumulative along-route distance for each vertex of a polyline. */
function cumulativeLengths(route: readonly LngLat[]): number[] {
  const cum = [0];
  for (let i = 1; i < route.length; i++) {
    cum.push(cum[i - 1]! + haversineM(route[i - 1]!, route[i]!));
  }
  return cum;
}

/**
 * Project a point onto a segment using an equirectangular local approximation
 * (adequate for the short spans inside an enforcement corridor).
 */
function projectOnSegment(
  p: LngLat,
  a: LngLat,
  b: LngLat,
): { fraction: number; crossTrackM: number } {
  const latRef = ((a[1] + b[1]) / 2) * (Math.PI / 180);
  const mPerDegLat = 111_320;
  const mPerDegLng = 111_320 * Math.cos(latRef);
  const ax = a[0] * mPerDegLng;
  const ay = a[1] * mPerDegLat;
  const bx = b[0] * mPerDegLng;
  const by = b[1] * mPerDegLat;
  const px = p[0] * mPerDegLng;
  const py = p[1] * mPerDegLat;
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  const fraction =
    lenSq === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const cx = ax + fraction * dx;
  const cy = ay + fraction * dy;
  const crossTrackM = Math.hypot(px - cx, py - cy);
  return { fraction, crossTrackM };
}

/**
 * Snap a GPS fix to the nearest point on the route polyline.
 * Naive nearest-road is not acceptable inside zones; the online matcher below
 * constrains this with forward-progress plausibility (Plan A §10).
 */
export function projectToRoute(
  route: readonly LngLat[],
  point: LngLat,
  horizontalAccuracyM = 10,
): Projection {
  const cum = cumulativeLengths(route);
  let best: Projection | null = null;
  for (let i = 1; i < route.length; i++) {
    const { fraction, crossTrackM } = projectOnSegment(point, route[i - 1]!, route[i]!);
    const segLen = cum[i]! - cum[i - 1]!;
    const distanceAlongM = cum[i - 1]! + fraction * segLen;
    if (!best || crossTrackM < best.crossTrackM) {
      const denom = Math.max(5, horizontalAccuracyM);
      const confidence = Math.max(0, Math.min(1, 1 - crossTrackM / (denom * 3)));
      best = { distanceAlongM, crossTrackM, confidence };
    }
  }
  return best ?? { distanceAlongM: 0, crossTrackM: Infinity, confidence: 0 };
}

export interface MatchResult extends Projection {
  /** True when position was interpolated through a signal dropout. */
  interpolated: boolean;
}

/**
 * Online map-matcher for a single corridor. Enforces (near-)monotonic forward
 * progress to resist parallel-road ambiguity, and interpolates position along
 * the known route during tunnel/GPS dropouts while keeping timing intact.
 */
export class CorridorMatcher {
  private readonly route: readonly LngLat[];
  private lastDistanceM = 0;
  private lastTSec: number | null = null;
  private lastSpeedMps = 0;

  constructor(route: readonly LngLat[]) {
    if (route.length < 2) throw new Error("route needs at least two points");
    this.route = route;
  }

  /**
   * @param point GPS fix, or null for a dropout (no fix this tick).
   */
  update(
    point: LngLat | null,
    tSec: number,
    horizontalAccuracyM: number,
    speedMps = 0,
  ): MatchResult {
    // True dropout (no fix or wildly inaccurate): dead-reckon along the route.
    // Merely poor fixes still carry usable along-track position.
    if (point === null || horizontalAccuracyM > 100) {
      const dt = this.lastTSec === null ? 0 : tSec - this.lastTSec;
      const advance = Math.max(0, this.lastSpeedMps * dt);
      this.lastDistanceM += advance;
      this.lastTSec = tSec;
      return {
        distanceAlongM: this.lastDistanceM,
        crossTrackM: Infinity,
        confidence: 0.2,
        interpolated: true,
      };
    }

    const proj = projectToRoute(this.route, point, horizontalAccuracyM);
    // Forward-progress constraint: never regress by more than accuracy allows.
    const minAllowed = this.lastDistanceM - Math.max(10, horizontalAccuracyM);
    const distanceAlongM = Math.max(minAllowed, proj.distanceAlongM);

    this.lastDistanceM = Math.max(this.lastDistanceM, distanceAlongM);
    this.lastTSec = tSec;
    this.lastSpeedMps = speedMps;
    return { ...proj, distanceAlongM: this.lastDistanceM, interpolated: false };
  }
}
