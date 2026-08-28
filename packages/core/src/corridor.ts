import type { Corridor, CorridorSegment } from "./types.js";
import { kmhToMps, mpsToKmh } from "./units.js";

/**
 * Minimum legal time for a set of segments, seconds.
 * t_min = Σ (Lᵢ / vᵢ) — the piecewise sum required for multi-limit corridors
 * so each segment's own cap is respected (Plan A §4.2).
 */
export function minLegalTimeSec(segments: readonly CorridorSegment[]): number {
  return segments.reduce(
    (acc, s) => acc + s.lengthM / kmhToMps(s.speedLimitKmh),
    0,
  );
}

/** Total length of the segment list, metres. */
export function segmentsLengthM(segments: readonly CorridorSegment[]): number {
  return segments.reduce((acc, s) => acc + s.lengthM, 0);
}

/**
 * s146B weighted average speed limit, km/h.
 * Equivalent to L / t_min (distance-weighted harmonic mean of the limits).
 */
export function weightedLimitKmh(segments: readonly CorridorSegment[]): number {
  const length = segmentsLengthM(segments);
  const tMin = minLegalTimeSec(segments);
  if (tMin <= 0) return 0;
  return mpsToKmh(length / tMin);
}

/** Posted limit at a distance `d` (metres) along the corridor, km/h. */
export function limitAtDistanceKmh(
  segments: readonly CorridorSegment[],
  distanceM: number,
): number {
  let cursor = 0;
  for (const s of segments) {
    cursor += s.lengthM;
    if (distanceM < cursor) return s.speedLimitKmh;
  }
  const last = segments[segments.length - 1];
  return last ? last.speedLimitKmh : 0;
}

/**
 * Minimum legal time for the distance still ahead, seconds.
 * Sums per remaining segment (partial current segment + full later segments)
 * so multi-limit corridors are handled exactly (Plan A §4.2).
 */
export function remainingMinTimeSec(
  segments: readonly CorridorSegment[],
  distanceM: number,
): number {
  let cursor = 0;
  let remaining = 0;
  for (const s of segments) {
    const segStart = cursor;
    const segEnd = cursor + s.lengthM;
    cursor = segEnd;
    if (distanceM >= segEnd) continue;
    const fromM = Math.max(distanceM, segStart);
    const lenAhead = segEnd - fromM;
    remaining += lenAhead / kmhToMps(s.speedLimitKmh);
  }
  return remaining;
}

/** Build a corridor with derived fields (weighted limit) filled in. */
export function makeCorridor(
  input: Omit<Corridor, "weightedLimitKmh" | "totalLengthM"> &
    Partial<Pick<Corridor, "weightedLimitKmh" | "totalLengthM">>,
): Corridor {
  const totalLengthM = input.totalLengthM ?? segmentsLengthM(input.segments);
  const weighted =
    input.weightedLimitKmh ?? weightedLimitKmh(input.segments);
  return {
    ...input,
    totalLengthM,
    weightedLimitKmh: weighted,
  };
}
