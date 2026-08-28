import { describe, expect, it } from "vitest";
import { MATAKANA_CORRIDOR } from "@speed-camera-nz/core";
import { buildDrivingView } from "./drivingModel.js";

describe("driving view-model", () => {
  it("shows speedometer only when not in a zone", () => {
    const v = buildDrivingView({ currentSpeedKmh: 52.4 });
    expect(v.inZone).toBe(false);
    expect(v.currentSpeedKmh).toBe(52);
    expect(v.result).toBeNull();
  });

  it("coaches EASE OFF with a voice cue inside a zone", () => {
    const v = buildDrivingView({
      currentSpeedKmh: 90,
      corridor: MATAKANA_CORRIDOR,
      sample: { tSec: 120, distanceM: 3000, speedMps: 25, horizontalAccuracyM: 6 },
      baseBufferKmh: 3,
    });
    expect(v.inZone).toBe(true);
    expect(v.statusLabel).toBe("EASE OFF");
    expect(v.statusColor).toBe("#fbbf24");
    expect(v.voiceCue).toContain("Ease off");
    expect(v.avgLabel).toMatch(/km\/h$/);
  });

  it("surfaces the honest 'joined late' message", () => {
    const v = buildDrivingView({
      currentSpeedKmh: 80,
      corridor: MATAKANA_CORRIDOR,
      sample: { tSec: 60, distanceM: 2000, speedMps: 22, horizontalAccuracyM: 6 },
      trackingStartedLate: true,
    });
    expect(v.statusLabel).toBe("—");
    expect(v.message).toContain("before tracking started");
  });
});
