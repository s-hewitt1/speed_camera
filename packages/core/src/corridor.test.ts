import { describe, expect, it } from "vitest";
import {
  limitAtDistanceKmh,
  minLegalTimeSec,
  remainingMinTimeSec,
  segmentsLengthM,
  weightedLimitKmh,
} from "./corridor.js";
import type { CorridorSegment } from "./types.js";

const GOLDEN: CorridorSegment[] = [{ lengthM: 4889, speedLimitKmh: 80 }];
const MULTI: CorridorSegment[] = [
  { lengthM: 1000, speedLimitKmh: 100 },
  { lengthM: 1000, speedLimitKmh: 50 },
];

describe("corridor maths", () => {
  it("computes t_min for the Matakana golden corridor", () => {
    expect(minLegalTimeSec(GOLDEN)).toBeCloseTo(220.005, 2);
  });

  it("weighted limit of a single-limit corridor equals the limit", () => {
    expect(weightedLimitKmh(GOLDEN)).toBeCloseTo(80, 6);
  });

  it("computes the s146B weighted limit of a multi-limit corridor", () => {
    // 1000 m @100 = 36 s, 1000 m @50 = 72 s → 108 s total.
    expect(minLegalTimeSec(MULTI)).toBeCloseTo(108, 6);
    // 2000 m / 108 s = 18.518 m/s = 66.667 km/h.
    expect(weightedLimitKmh(MULTI)).toBeCloseTo(66.6667, 3);
  });

  it("returns the posted limit at a given distance", () => {
    expect(limitAtDistanceKmh(MULTI, 500)).toBe(100);
    expect(limitAtDistanceKmh(MULTI, 999)).toBe(100);
    expect(limitAtDistanceKmh(MULTI, 1000)).toBe(50);
    expect(limitAtDistanceKmh(MULTI, 1500)).toBe(50);
  });

  it("computes remaining minimum time per remaining segment", () => {
    expect(remainingMinTimeSec(MULTI, 0)).toBeCloseTo(108, 6);
    expect(remainingMinTimeSec(MULTI, 1000)).toBeCloseTo(72, 6);
    expect(remainingMinTimeSec(MULTI, 1500)).toBeCloseTo(36, 6);
  });

  it("sums segment lengths", () => {
    expect(segmentsLengthM(MULTI)).toBe(2000);
  });
});
