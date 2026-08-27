/**
 * Headless view-model for the Driving screen. Pure: turns core engine output
 * into render-ready strings/colours so the UI is a thin renderer and the logic
 * stays unit-testable (Plan A operating rule #2).
 */
import {
  type AvgSpeedResult,
  type Corridor,
  type TrackSample,
  evaluateAvgSpeed,
  roundTo,
} from "@speed-camera-nz/core";

export interface DrivingInput {
  currentSpeedKmh: number;
  corridor?: Corridor;
  sample?: TrackSample;
  baseBufferKmh?: number;
  trackingStartedLate?: boolean;
}

export interface DrivingView {
  currentSpeedKmh: number;
  inZone: boolean;
  statusLabel: string;
  statusColor: string;
  avgLabel: string;
  targetLabel: string;
  limitLabel: string;
  signalLabel: string;
  message: string | null;
  voiceCue: string | null;
  result: AvgSpeedResult | null;
}

const STATUS_COLORS: Record<string, string> = {
  LEGAL: "#4ade80",
  EASE_OFF: "#fbbf24",
  OVER_CANNOT_RECOVER: "#f87171",
  UNAVAILABLE: "#9aa6c8",
};

const STATUS_LABELS: Record<string, string> = {
  LEGAL: "LEGAL",
  EASE_OFF: "EASE OFF",
  OVER_CANNOT_RECOVER: "OVER",
  UNAVAILABLE: "—",
};

function kmh(v: number | null): string {
  return v === null ? "—" : `${roundTo(v, 0)} km/h`;
}

export function buildDrivingView(input: DrivingInput): DrivingView {
  const currentSpeedKmh = roundTo(input.currentSpeedKmh, 0);

  if (!input.corridor || !input.sample) {
    return {
      currentSpeedKmh,
      inZone: false,
      statusLabel: "",
      statusColor: STATUS_COLORS.LEGAL!,
      avgLabel: "—",
      targetLabel: "—",
      limitLabel: "—",
      signalLabel: "",
      message: null,
      voiceCue: null,
      result: null,
    };
  }

  const result = evaluateAvgSpeed(input.corridor, input.sample, {
    baseBufferKmh: input.baseBufferKmh,
    trackingStartedLate: input.trackingStartedLate,
  });

  let voiceCue: string | null = null;
  if (result.status === "EASE_OFF") {
    voiceCue = `Ease off. Hold ${kmh(result.targetKmh)} average.`;
  } else if (result.status === "OVER_CANNOT_RECOVER") {
    voiceCue = "Average over the limit.";
  }

  return {
    currentSpeedKmh,
    inZone: true,
    statusLabel: STATUS_LABELS[result.status] ?? result.status,
    statusColor: STATUS_COLORS[result.status] ?? "#9aa6c8",
    avgLabel: kmh(result.avgSpeedKmh),
    targetLabel: kmh(result.targetKmh),
    limitLabel: kmh(result.currentLimitKmh),
    signalLabel: result.signal,
    message: result.message,
    voiceCue,
    result,
  };
}
