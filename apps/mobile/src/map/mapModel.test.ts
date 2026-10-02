import { describe, expect, it } from "vitest";
import { parseStaticArtifact } from "@speed-camera-nz/core";
import artifact from "../data/static-artifact.json";
import {
  filterMapAssets,
  projectNz,
  toMapPoints,
} from "./mapModel.js";

const parsed = parseStaticArtifact(artifact);

describe("map projection + filters", () => {
  it("projects NZ coordinates into the canvas", () => {
    const auckland = projectNz(174.76, -36.85);
    expect(auckland.xPct).toBeGreaterThan(40);
    expect(auckland.xPct).toBeLessThan(80);
    expect(auckland.yPct).toBeGreaterThan(5);
    expect(auckland.yPct).toBeLessThan(40);
  });

  it("filters the bundled artifact by type", () => {
    const cameras = filterMapAssets(
      parsed.assets,
      new Set(["spot_camera", "red_light_camera"]),
      new Set(),
    );
    expect(cameras.every((a) => a.type === "spot_camera" || a.type === "red_light_camera")).toBe(
      true,
    );
    expect(cameras.length).toBeGreaterThan(0);
  });

  it("filters EV chargers by connector", () => {
    const chademo = filterMapAssets(parsed.assets, new Set(["ev_charger"]), new Set(["CHAdeMO"]));
    expect(chademo.length).toBe(1);
    const ccs = filterMapAssets(parsed.assets, new Set(["ev_charger"]), new Set(["CCS"]));
    expect(ccs.length).toBe(2);
  });

  it("places every fixture asset on the map canvas", () => {
    const points = toMapPoints(parsed.assets);
    expect(points.length).toBe(parsed.assets.length);
    for (const p of points) {
      expect(p.xPct).toBeGreaterThan(0);
      expect(p.xPct).toBeLessThan(100);
      expect(p.yPct).toBeGreaterThan(0);
      expect(p.yPct).toBeLessThan(100);
    }
  });
});
