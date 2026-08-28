import { describe, expect, it } from "vitest";
import { CorridorMatcher, projectToRoute } from "./mapmatch.js";
import { MATAKANA_ROUTE } from "./replay/traces.js";
import type { LngLat } from "./types.js";

describe("map-matching", () => {
  it("projects a point near the start to a small along-distance", () => {
    const near: LngLat = [174.7101, -36.3995];
    const proj = projectToRoute(MATAKANA_ROUTE, near, 8);
    expect(proj.distanceAlongM).toBeGreaterThan(0);
    expect(proj.distanceAlongM).toBeLessThan(120);
    expect(proj.crossTrackM).toBeLessThan(20);
    expect(proj.confidence).toBeGreaterThan(0.5);
  });

  it("lowers confidence for a point far off the route (parallel road)", () => {
    const off: LngLat = [174.713, -36.38];
    const proj = projectToRoute(MATAKANA_ROUTE, off, 10);
    expect(proj.crossTrackM).toBeGreaterThan(50);
    expect(proj.confidence).toBeLessThan(0.3);
  });

  it("enforces forward progress and never regresses", () => {
    const matcher = new CorridorMatcher(MATAKANA_ROUTE);
    const a = matcher.update([174.71, -36.395], 5, 8, 22);
    const b = matcher.update([174.71, -36.39], 10, 8, 22);
    // A backward-looking jitter fix must not pull distance backwards.
    const c = matcher.update([174.71, -36.398], 15, 8, 22);
    expect(b.distanceAlongM).toBeGreaterThanOrEqual(a.distanceAlongM);
    expect(c.distanceAlongM).toBeGreaterThanOrEqual(b.distanceAlongM);
  });

  it("dead-reckons through a dropout while keeping timing", () => {
    const matcher = new CorridorMatcher(MATAKANA_ROUTE);
    matcher.update([174.71, -36.395], 5, 8, 20);
    const before = matcher.update([174.71, -36.39], 10, 8, 20);
    const gap = matcher.update(null, 20, 999, 20); // 10 s tunnel at 20 m/s
    expect(gap.interpolated).toBe(true);
    expect(gap.distanceAlongM).toBeCloseTo(before.distanceAlongM + 200, 0);
  });
});
