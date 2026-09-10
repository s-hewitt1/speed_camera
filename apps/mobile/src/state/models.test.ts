import { describe, expect, it } from "vitest";
import {
  clampAlertDistanceM,
  defaultSnapshot,
  deleteTrip,
  isZeroBuffer,
  summariseTrips,
  togglePack,
} from "./models.js";

describe("settings helpers", () => {
  it("defaults to a 3 km/h buffer and 800 m alerts with telemetry off", () => {
    const snap = defaultSnapshot();
    expect(snap.settings.bufferKmh).toBe(3);
    expect(snap.settings.alertDistanceM).toBe(800);
    expect(snap.settings.telemetryOptIn).toBe(false);
    expect(snap.onboarded).toBe(false);
    expect(snap.trips).toHaveLength(1);
  });

  it("clamps alert distance to 200 m–2 km in 100 m steps", () => {
    expect(clampAlertDistanceM(50)).toBe(200);
    expect(clampAlertDistanceM(250)).toBe(300);
    expect(clampAlertDistanceM(2500)).toBe(2000);
  });

  it("warns when the user picks a 0 km/h buffer", () => {
    expect(isZeroBuffer(0)).toBe(true);
    expect(isZeroBuffer(3)).toBe(false);
  });
});

describe("trip log", () => {
  it("aggregates the seeded Matakana trip", () => {
    const stats = summariseTrips(defaultSnapshot().trips);
    expect(stats.tripCount).toBe(1);
    expect(stats.totalDistanceKm).toBe(4.9);
    expect(stats.zonesDriven).toBe(1);
    expect(stats.camerasPassed).toBe(2);
    expect(stats.potentialTicketsAvoided).toBe(1);
    expect(stats.compliantTrips).toBe(1);
  });

  it("deletes a trip and can clear the log", () => {
    const next = deleteTrip(defaultSnapshot().trips, "trip-matakana-demo");
    expect(next).toHaveLength(0);
    expect(summariseTrips(next).tripCount).toBe(0);
  });
});

describe("offline packs", () => {
  it("toggles a regional pack on and off", () => {
    expect(togglePack(["auckland"], "waikato")).toEqual(["auckland", "waikato"]);
    expect(togglePack(["auckland", "waikato"], "waikato")).toEqual(["auckland"]);
  });
});
