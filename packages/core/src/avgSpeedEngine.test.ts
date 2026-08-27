import { describe, expect, it } from "vitest";
import { evaluateAvgSpeed } from "./avgSpeedEngine.js";
import { MATAKANA_CORRIDOR, MULTI_LIMIT_CORRIDOR } from "./replay/traces.js";
import type { TrackSample } from "./types.js";

function sample(partial: Partial<TrackSample>): TrackSample {
  return {
    tSec: 1,
    distanceM: 0,
    speedMps: 0,
    horizontalAccuracyM: 6,
    ...partial,
  };
}

describe("average-speed engine (time-primary)", () => {
  it("is LEGAL when comfortably under budget", () => {
    const r = evaluateAvgSpeed(
      MATAKANA_CORRIDOR,
      sample({ distanceM: 2000, tSec: 95 }),
      { baseBufferKmh: 0 },
    );
    expect(r.status).toBe("LEGAL");
    expect(r.avgSpeedKmh).toBeCloseTo(75.8, 1);
    expect(r.maxAvgRemainingKmh!).toBeGreaterThan(80);
    expect(r.currentLimitKmh).toBe(80);
  });

  it("says EASE OFF when the max sustainable average drops below the limit", () => {
    const r = evaluateAvgSpeed(
      MATAKANA_CORRIDOR,
      sample({ distanceM: 3000, tSec: 120 }),
      { baseBufferKmh: 0 },
    );
    expect(r.status).toBe("EASE_OFF");
    // (4889-3000)/(220.005-120) = 18.889 m/s = 68.0 km/h.
    expect(r.maxAvgRemainingKmh!).toBeCloseTo(68.0, 1);
    expect(r.targetKmh!).toBeCloseTo(68.0, 1);
  });

  it("is OVER — cannot recover when the corridor finishes over the limit", () => {
    // Finished 4889 m in 210 s (< 220 s min) → average above the limit.
    const r = evaluateAvgSpeed(
      MATAKANA_CORRIDOR,
      sample({ distanceM: 4889, tSec: 210 }),
      { baseBufferKmh: 3 },
    );
    expect(r.status).toBe("OVER_CANNOT_RECOVER");
    expect(r.maxAvgRemainingKmh).toBeNull();
    expect(r.avgSpeedKmh!).toBeGreaterThan(80);
    expect(r.message).toContain("over");
  });

  it("is guaranteed LEGAL once enough time is banked before the finish", () => {
    // Drove slowly: already past t_min with distance remaining → cannot be over.
    const r = evaluateAvgSpeed(
      MATAKANA_CORRIDOR,
      sample({ distanceM: 4000, tSec: 225 }),
      { baseBufferKmh: 3 },
    );
    expect(r.status).toBe("LEGAL");
  });

  it("refuses to compute when tracking started late", () => {
    const r = evaluateAvgSpeed(
      MATAKANA_CORRIDOR,
      sample({ distanceM: 2000, tSec: 90 }),
      { trackingStartedLate: true },
    );
    expect(r.status).toBe("UNAVAILABLE");
    expect(r.avgSpeedKmh).toBeNull();
    expect(r.message).toContain("before tracking started");
  });

  it("flags low confidence and widens the buffer on poor signal", () => {
    const good = evaluateAvgSpeed(
      MATAKANA_CORRIDOR,
      sample({ distanceM: 2000, tSec: 95, horizontalAccuracyM: 6 }),
      { baseBufferKmh: 3 },
    );
    const poor = evaluateAvgSpeed(
      MATAKANA_CORRIDOR,
      sample({ distanceM: 2000, tSec: 95, horizontalAccuracyM: 60 }),
      { baseBufferKmh: 3 },
    );
    expect(good.lowConfidence).toBe(false);
    expect(good.signal).toBe("good");
    expect(poor.lowConfidence).toBe(true);
    expect(poor.signal).toBe("unusable");
    expect(poor.effectiveBufferKmh).toBeGreaterThan(good.effectiveBufferKmh);
  });

  it("respects each remaining segment's cap in a multi-limit corridor", () => {
    // Drove the 100 km/h segment fast; now in the 50 km/h segment.
    const r = evaluateAvgSpeed(
      MULTI_LIMIT_CORRIDOR,
      sample({ distanceM: 1000, tSec: 30 }),
      { baseBufferKmh: 0 },
    );
    expect(r.currentLimitKmh).toBe(50);
    // (2000-1000)/(108-30) = 12.82 m/s = 46.15 km/h < 50 → must ease off.
    expect(r.maxAvgRemainingKmh!).toBeCloseTo(46.15, 1);
    expect(r.status).toBe("EASE_OFF");
  });

  it("gives a final legal verdict when the corridor is completed on time", () => {
    const r = evaluateAvgSpeed(
      MATAKANA_CORRIDOR,
      sample({ distanceM: 4889, tSec: 225 }),
      { baseBufferKmh: 3 },
    );
    expect(r.status).toBe("LEGAL");
    expect(r.distanceRemainingM).toBe(0);
    expect(r.message).toContain("complete");
  });
});
