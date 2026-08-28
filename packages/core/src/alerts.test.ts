import { describe, expect, it } from "vitest";
import { evaluateAlerts } from "./alerts.js";
import type { Asset, DriverState, LngLat } from "./types.js";

const DRIVER_POS: LngLat = [174.71, -36.4];
const AHEAD: LngLat = [174.71, -36.3956]; // ≈ 490 m north

function asset(partial: Partial<Asset>): Asset {
  return {
    id: "a1",
    type: "spot_camera",
    position: AHEAD,
    headingDeg: 0,
    roadName: null,
    region: "Auckland",
    speedLimitKmh: 80,
    attributes: {},
    source: "nzta",
    confidence: 1,
    isActive: true,
    ...partial,
  };
}

function driver(partial: Partial<DriverState>): DriverState {
  return {
    position: DRIVER_POS,
    bearingDeg: 0,
    alertDistanceM: 800,
    directionFilter: true,
    ...partial,
  };
}

describe("alert engine", () => {
  it("announces an in-range, correctly-directed asset", () => {
    const alerts = evaluateAlerts([asset({})], driver({}));
    expect(alerts).toHaveLength(1);
    expect(alerts[0]!.message).toContain("Speed camera ahead");
    expect(alerts[0]!.distanceM).toBeGreaterThan(450);
    expect(alerts[0]!.distanceM).toBeLessThan(520);
  });

  it("suppresses assets beyond the alert distance", () => {
    const alerts = evaluateAlerts([asset({})], driver({ alertDistanceM: 300 }));
    expect(alerts).toHaveLength(0);
  });

  it("direction-filters oncoming-only assets", () => {
    const alerts = evaluateAlerts([asset({})], driver({ bearingDeg: 180 }));
    expect(alerts).toHaveLength(0);
  });

  it("gates Phase-2 asset types off while the live backend is disabled", () => {
    const alerts = evaluateAlerts([asset({ type: "police" })], driver({}));
    expect(alerts).toHaveLength(0);
  });

  it("does not alert for EV chargers (map-only)", () => {
    const alerts = evaluateAlerts([asset({ type: "ev_charger" })], driver({}));
    expect(alerts).toHaveLength(0);
  });
});
