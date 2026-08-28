import type {
  AvgSpeedResult,
  Corridor,
  TrackSample,
} from "./types.js";
import {
  limitAtDistanceKmh,
  minLegalTimeSec,
  segmentsLengthM,
} from "./corridor.js";
import { mpsToKmh } from "./units.js";
import { bufferWideningKmh, signalFromAccuracy } from "./signal.js";
import { DEFAULT_SAFETY_BUFFER_KMH } from "./config.js";

export interface EvaluateOptions {
  /** User-selected baseline buffer, km/h under the posted limit. */
  baseBufferKmh?: number;
  /**
   * True when foreground tracking started AFTER the surveyed entry point.
   * The average is then unknowable, so we refuse to guess (Plan A §4.5).
   */
  trackingStartedLate?: boolean;
}

/**
 * TIME-PRIMARY average-speed evaluation. Pure function — no I/O, no UI.
 *
 * Distance comes from GPS map-matched to the route; instantaneous speed is
 * display-only. The engine refuses to show a confident number when it cannot
 * honestly compute one.
 */
export function evaluateAvgSpeed(
  corridor: Corridor,
  sample: TrackSample,
  options: EvaluateOptions = {},
): AvgSpeedResult {
  const baseBuffer = options.baseBufferKmh ?? DEFAULT_SAFETY_BUFFER_KMH;
  const signal = signalFromAccuracy(sample.horizontalAccuracyM);
  const effectiveBufferKmh = baseBuffer + bufferWideningKmh(signal);
  const lowConfidence = signal === "unusable";

  const L = segmentsLengthM(corridor.segments);
  const tMin = minLegalTimeSec(corridor.segments);
  const d = Math.max(0, Math.min(sample.distanceM, L));
  const t = sample.tSec;
  const distanceRemainingM = Math.max(0, L - d);
  const currentLimitKmh = limitAtDistanceKmh(corridor.segments, d);

  const unavailable = (message: string): AvgSpeedResult => ({
    status: "UNAVAILABLE",
    avgSpeedKmh: null,
    maxAvgRemainingKmh: null,
    targetKmh: null,
    currentLimitKmh,
    effectiveBufferKmh,
    signal,
    distanceRemainingM,
    lowConfidence,
    message,
  });

  if (options.trackingStartedLate) {
    return unavailable(
      "Entered zone before tracking started — average unavailable.",
    );
  }
  if (t <= 0) {
    return unavailable("Waiting for a valid timing reference…");
  }

  const avgSpeedKmh = mpsToKmh(d / t);
  const bufferedLimitKmh = Math.max(0, currentLimitKmh - effectiveBufferKmh);
  // Small epsilons keep float knife-edges off the compliance boundary.
  const EPS = 0.05;

  // Finished the corridor: the average is now final. This is the only place an
  // over-the-limit average is truly unrecoverable (you can no longer slow down).
  if (d >= L - 0.5) {
    const compliant = t >= tMin - EPS;
    return {
      status: compliant ? "LEGAL" : "OVER_CANNOT_RECOVER",
      avgSpeedKmh,
      maxAvgRemainingKmh: null,
      targetKmh: null,
      currentLimitKmh,
      effectiveBufferKmh,
      signal,
      distanceRemainingM: 0,
      lowConfidence,
      message: compliant
        ? "Zone complete — legal average."
        : "Zone complete — average over the limit.",
    };
  }

  // Already banked at least the minimum legal time: any further time only
  // lowers the average, so a ticket is now impossible — honestly LEGAL.
  const remainingTimeBudget = tMin - t;
  if (remainingTimeBudget <= EPS) {
    return {
      status: "LEGAL",
      avgSpeedKmh,
      maxAvgRemainingKmh: currentLimitKmh,
      targetKmh: bufferedLimitKmh,
      currentLimitKmh,
      effectiveBufferKmh,
      signal,
      distanceRemainingM,
      lowConfidence,
      message: lowConfidence
        ? "GPS accuracy low — treat the figure as a range, not exact."
        : null,
    };
  }

  const maxAvgRemainingKmh = mpsToKmh(distanceRemainingM / remainingTimeBudget);
  const isLegal = maxAvgRemainingKmh >= bufferedLimitKmh;

  return {
    status: isLegal ? "LEGAL" : "EASE_OFF",
    avgSpeedKmh,
    maxAvgRemainingKmh,
    targetKmh: isLegal ? bufferedLimitKmh : maxAvgRemainingKmh,
    currentLimitKmh,
    effectiveBufferKmh,
    signal,
    distanceRemainingM,
    lowConfidence,
    message: lowConfidence
      ? "GPS accuracy low — treat the figure as a range, not exact."
      : null,
  };
}
