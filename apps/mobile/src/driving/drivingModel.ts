/**
 * Headless view-model for the Driving screen. Pure: turns core engine output
 * into render-ready strings/colours so the UI is a thin renderer and the logic
 * stays unit-testable (Plan A operating rule #2).
 */
import {
  type Asset,
  type AvgSpeedResult,
  type Corridor,
  type PendingAlert,
  type TrackSample,
  evaluateAlerts,
  evaluateAvgSpeed,
  minLegalTimeSec,
  roundTo,
} from "@speed-camera-nz/core";

export interface DrivingInput {
  currentSpeedKmh: number;
  corridor?: Corridor;
  sample?: TrackSample;
  baseBufferKmh?: number;
  trackingStartedLate?: boolean;
  assets?: readonly Asset[];
  alertDistanceM?: number;
  directionFilter?: boolean;
  driverPosition?: readonly [number, number];
  driverBearingDeg?: number | null;
}

export interface NearbyAlertView {
  id: string;
  title: string;
  distanceLabel: string;
  message: string;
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
  remainingLabel: string;
  message: string | null;
  voiceCue: string | null;
  result: AvgSpeedResult | null;
  nearby: NearbyAlertView[];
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

function formatRemaining(distanceM: number, timeSec: number): string {
  const km = roundTo(distanceM / 1000, 1);
  const mins = Math.max(0, Math.round(timeSec / 60));
  if (distanceM < 1) return "At exit";
  if (mins < 1) return `${km} km · <1 min`;
  return `${km} km · ${mins} min`;
}

function alertTitle(alert: PendingAlert): string {
  const road = alert.asset.roadName ?? alert.asset.type.replaceAll("_", " ");
  return road;
}

function distanceLabel(m: number): string {
  return m >= 1000 ? `${roundTo(m / 1000, 1)} km` : `${Math.round(m)} m`;
}

export function buildDrivingView(input: DrivingInput): DrivingView {
  const currentSpeedKmh = roundTo(input.currentSpeedKmh, 0);

  const nearbyRaw =
    input.assets && input.driverPosition
      ? evaluateAlerts(input.assets, {
          position: input.driverPosition,
          bearingDeg: input.driverBearingDeg ?? null,
          alertDistanceM: input.alertDistanceM ?? 800,
          directionFilter: input.directionFilter ?? true,
        })
      : [];

  const nearby: NearbyAlertView[] = nearbyRaw.slice(0, 4).map((a) => ({
    id: a.asset.id,
    title: alertTitle(a),
    distanceLabel: distanceLabel(a.distanceM),
    message: a.message,
  }));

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
      remainingLabel: "",
      message: null,
      voiceCue: null,
      result: null,
      nearby,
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
  } else if (nearby[0] && result.status === "LEGAL") {
    voiceCue = nearby[0].message;
  }

  const tMin = minLegalTimeSec(input.corridor.segments);
  const timeRemainingSec = Math.max(0, tMin - input.sample.tSec);

  return {
    currentSpeedKmh,
    inZone: true,
    statusLabel: STATUS_LABELS[result.status] ?? result.status,
    statusColor: STATUS_COLORS[result.status] ?? "#9aa6c8",
    avgLabel: kmh(result.avgSpeedKmh),
    targetLabel: kmh(result.targetKmh),
    limitLabel: kmh(result.currentLimitKmh),
    signalLabel: result.signal,
    remainingLabel: formatRemaining(result.distanceRemainingM, timeRemainingSec),
    message: result.message,
    voiceCue,
    result,
    nearby,
  };
}
