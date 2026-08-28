import type { SignalQuality } from "./types.js";

/** Map horizontal accuracy (metres) to a signal-quality bucket (Plan A §4.4). */
export function signalFromAccuracy(horizontalAccuracyM: number): SignalQuality {
  if (!Number.isFinite(horizontalAccuracyM) || horizontalAccuracyM < 0) {
    return "unusable";
  }
  if (horizontalAccuracyM <= 10) return "good";
  if (horizontalAccuracyM <= 25) return "fair";
  if (horizontalAccuracyM <= 50) return "poor";
  return "unusable";
}

/** Extra km/h added to the safety buffer as signal degrades. */
export function bufferWideningKmh(signal: SignalQuality): number {
  switch (signal) {
    case "good":
      return 0;
    case "fair":
      return 2;
    case "poor":
      return 4;
    case "unusable":
      return 6;
  }
}
