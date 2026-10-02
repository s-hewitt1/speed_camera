/**
 * On-device Phase-1 settings and trip log. Pure helpers so settings/privacy
 * behaviour is unit-tested without React Native.
 */
import {
  DEFAULT_ALERT_DISTANCE_M,
  DEFAULT_SAFETY_BUFFER_KMH,
  SAFETY_BUFFERS_KMH,
} from "@speed-camera-nz/core";

export type SafetyBufferKmh = (typeof SAFETY_BUFFERS_KMH)[number];
export type SpeedUnits = "kmh" | "mph";

export interface UserSettings {
  bufferKmh: SafetyBufferKmh;
  alertDistanceM: number;
  voiceEnabled: boolean;
  units: SpeedUnits;
  directionFilter: boolean;
  telemetryOptIn: boolean;
}

export interface Trip {
  id: string;
  startedAtIso: string;
  endedAtIso: string;
  distanceM: number;
  maxSpeedKmh: number;
  avgSpeedKmh: number;
  zonesEncountered: string[];
  camerasPassed: string[];
  compliant: boolean;
  potentialTicketsAvoided: number;
}

export interface OfflinePack {
  id: string;
  name: string;
  region: string;
  sizeLabel: string;
  bundled: boolean;
}

export interface AppSnapshot {
  onboarded: boolean;
  settings: UserSettings;
  trips: Trip[];
  downloadedPackIds: string[];
}

export const DEFAULT_SETTINGS: UserSettings = {
  bufferKmh: DEFAULT_SAFETY_BUFFER_KMH,
  alertDistanceM: DEFAULT_ALERT_DISTANCE_M,
  voiceEnabled: true,
  units: "kmh",
  directionFilter: true,
  telemetryOptIn: false,
};

/** Seed trip so the Log tab is demonstrable without a real drive. */
export const SEED_TRIPS: Trip[] = [
  {
    id: "trip-matakana-demo",
    startedAtIso: "2026-08-27T21:00:00+12:00",
    endedAtIso: "2026-08-27T21:04:24+12:00",
    distanceM: 4889,
    maxSpeedKmh: 82,
    avgSpeedKmh: 77,
    zonesEncountered: ["Warkworth → Matakana"],
    camerasPassed: ["Matakana Road (avg-speed)", "Great South Road (spot)"],
    compliant: true,
    potentialTicketsAvoided: 1,
  },
];

export const DEFAULT_PACKS: OfflinePack[] = [
  {
    id: "auckland",
    name: "Auckland",
    region: "Auckland",
    sizeLabel: "bundled fixture",
    bundled: true,
  },
  {
    id: "waikato",
    name: "Waikato",
    region: "Waikato",
    sizeLabel: "~8 MB vector",
    bundled: false,
  },
  {
    id: "desert-road",
    name: "Desert Road",
    region: "Manawatu-Whanganui",
    sizeLabel: "~4 MB vector",
    bundled: false,
  },
];

export function defaultSnapshot(): AppSnapshot {
  return {
    onboarded: false,
    settings: { ...DEFAULT_SETTINGS },
    trips: [...SEED_TRIPS],
    downloadedPackIds: DEFAULT_PACKS.filter((p) => p.bundled).map((p) => p.id),
  };
}

export function clampAlertDistanceM(metres: number): number {
  return Math.min(2000, Math.max(200, Math.round(metres / 100) * 100));
}

export function isZeroBuffer(bufferKmh: number): boolean {
  return bufferKmh === 0;
}

export interface TripStats {
  tripCount: number;
  totalDistanceKm: number;
  zonesDriven: number;
  camerasPassed: number;
  potentialTicketsAvoided: number;
  compliantTrips: number;
}

export function summariseTrips(trips: readonly Trip[]): TripStats {
  return {
    tripCount: trips.length,
    totalDistanceKm: Math.round(trips.reduce((s, t) => s + t.distanceM, 0) / 100) / 10,
    zonesDriven: trips.reduce((s, t) => s + t.zonesEncountered.length, 0),
    camerasPassed: trips.reduce((s, t) => s + t.camerasPassed.length, 0),
    potentialTicketsAvoided: trips.reduce((s, t) => s + t.potentialTicketsAvoided, 0),
    compliantTrips: trips.filter((t) => t.compliant).length,
  };
}

export function deleteTrip(trips: readonly Trip[], id: string): Trip[] {
  return trips.filter((t) => t.id !== id);
}

export function togglePack(downloaded: readonly string[], id: string): string[] {
  return downloaded.includes(id)
    ? downloaded.filter((x) => x !== id)
    : [...downloaded, id];
}
