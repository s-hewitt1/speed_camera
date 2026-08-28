import type { AvgSpeedResult, Corridor, LngLat, TrackSample } from "../types.js";
import { CorridorMatcher } from "../mapmatch.js";
import { evaluateAvgSpeed } from "../avgSpeedEngine.js";
import type { TraceCase, TraceFix } from "./traces.js";

export interface ReplayStep {
  sample: TrackSample;
  result: AvgSpeedResult;
  interpolated: boolean;
}

export interface ReplaySummary {
  name: string;
  steps: ReplayStep[];
  finalStatus: string;
  finalAvgKmh: number | null;
  everOver: boolean;
  everLowConfidence: boolean;
  minConfidence: number;
}

/**
 * Replay a GPS trace headlessly through the map-matcher and average-speed
 * engine, returning every step plus a summary. This is the evidence harness
 * every downstream piece is verified against (Plan A §15).
 */
export function runReplay(
  corridor: Corridor,
  route: LngLat[],
  fixes: readonly TraceFix[],
  options: { baseBufferKmh?: number; trackingStartedLate?: boolean } = {},
): ReplaySummary {
  const matcher = new CorridorMatcher(route);
  const steps: ReplayStep[] = [];
  let everOver = false;
  let everLowConfidence = false;
  let minConfidence = 1;

  for (const fix of fixes) {
    const match = matcher.update(
      fix.point,
      fix.tSec,
      fix.accuracyM,
      fix.speedMps,
    );
    const sample: TrackSample = {
      tSec: fix.tSec,
      distanceM: match.distanceAlongM,
      speedMps: fix.speedMps,
      horizontalAccuracyM: fix.accuracyM,
    };
    const result = evaluateAvgSpeed(corridor, sample, {
      baseBufferKmh: options.baseBufferKmh,
      trackingStartedLate: options.trackingStartedLate,
    });
    if (result.status === "OVER_CANNOT_RECOVER") everOver = true;
    if (result.lowConfidence) everLowConfidence = true;
    minConfidence = Math.min(minConfidence, match.confidence);
    steps.push({ sample, result, interpolated: match.interpolated });
  }

  const last = steps[steps.length - 1]!;
  return {
    name: corridor.id,
    steps,
    finalStatus: last.result.status,
    finalAvgKmh: last.result.avgSpeedKmh,
    everOver,
    everLowConfidence,
    minConfidence,
  };
}

export interface CaseOutcome {
  name: string;
  passed: boolean;
  failures: string[];
  summary: ReplaySummary;
}

/** Run one trace case and check it against its expectations. */
export function runCase(tc: TraceCase): CaseOutcome {
  const summary = runReplay(tc.corridor, tc.route, tc.fixes, {
    baseBufferKmh: tc.baseBufferKmh,
    trackingStartedLate: tc.trackingStartedLate,
  });
  const failures: string[] = [];
  const e = tc.expect;

  if (e.finalStatus && summary.finalStatus !== e.finalStatus) {
    failures.push(
      `finalStatus expected ${e.finalStatus}, got ${summary.finalStatus}`,
    );
  }
  if (e.everOver !== undefined && summary.everOver !== e.everOver) {
    failures.push(`everOver expected ${e.everOver}, got ${summary.everOver}`);
  }
  if (e.lowConfidence !== undefined && summary.everLowConfidence !== e.lowConfidence) {
    failures.push(
      `lowConfidence expected ${e.lowConfidence}, got ${summary.everLowConfidence}`,
    );
  }
  if (e.finalAvgKmhApprox) {
    const [lo, hi] = e.finalAvgKmhApprox;
    const v = summary.finalAvgKmh;
    if (v === null || v < lo || v > hi) {
      failures.push(`finalAvg expected in [${lo},${hi}], got ${v}`);
    }
  }

  return { name: tc.name, passed: failures.length === 0, failures, summary };
}
