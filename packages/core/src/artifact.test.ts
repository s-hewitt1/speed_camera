import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { parseStaticArtifact, type StaticArtifactPayload } from "./artifact.js";
import { evaluateAlerts } from "./alerts.js";
import { MATAKANA_CORRIDOR } from "./replay/traces.js";

const here = dirname(fileURLToPath(import.meta.url));
const ARTIFACT_PATH = resolve(
  here,
  "../../../backend/pipeline/artifacts/assets.json",
);

function loadPipelineArtifact(): StaticArtifactPayload {
  return JSON.parse(readFileSync(ARTIFACT_PATH, "utf8")) as StaticArtifactPayload;
}

describe("static artifact parser", () => {
  it("parses the pipeline JSON into typed assets and corridors", () => {
    const parsed = parseStaticArtifact(loadPipelineArtifact());
    expect(parsed.assets.length).toBeGreaterThanOrEqual(6);
    expect(parsed.corridors.length).toBeGreaterThanOrEqual(1);

    const matakana = parsed.corridors.find((c) => c.nztaRef === "E000001");
    expect(matakana).toBeDefined();
    expect(matakana!.totalLengthM).toBe(MATAKANA_CORRIDOR.totalLengthM);
    expect(matakana!.weightedLimitKmh).toBe(80);

    const types = new Set(parsed.assets.map((a) => a.type));
    expect(types.has("spot_camera")).toBe(true);
    expect(types.has("red_light_camera")).toBe(true);
    expect(types.has("avg_speed_zone")).toBe(true);
    expect(types.has("ev_charger")).toBe(true);
  });

  it("feeds parsed assets into the alert engine at the Matakana entry", () => {
    const parsed = parseStaticArtifact(loadPipelineArtifact());
    const alerts = evaluateAlerts(parsed.assets, {
      position: MATAKANA_CORRIDOR.entry,
      bearingDeg: 1,
      alertDistanceM: 2000,
      directionFilter: false,
    });
    expect(alerts.some((a) => a.asset.type === "avg_speed_zone")).toBe(true);
  });
});
