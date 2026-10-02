/**
 * Parse the pipeline's versioned static artifact (JSON) into the shared
 * TypeScript domain types. Phase 1 ships this file with the app as the
 * offline asset mirror — no live backend required.
 */
import type { Asset, AssetSource, AssetType, Corridor } from "./types.js";
import { makeCorridor } from "./corridor.js";

export interface ArtifactAssetRow {
  id: string;
  type: string;
  lng: number;
  lat: number;
  heading_deg: number | null;
  road_name: string | null;
  region: string;
  speed_limit_kmh: number | null;
  attributes?: Record<string, unknown>;
  source: string;
  confidence: number;
  is_active: boolean;
}

export interface ArtifactCorridorRow {
  id: string;
  nzta_ref: string;
  direction_label: string;
  entry_lng: number;
  entry_lat: number;
  exit_lng: number;
  exit_lat: number;
  segments: { length_m: number; speed_limit_kmh: number }[];
  total_length_m: number;
  weighted_limit_kmh: number;
  is_enforcing: boolean;
  is_active?: boolean;
}

export interface StaticArtifactPayload {
  version: string;
  attribution: string;
  assets: ArtifactAssetRow[];
  corridors: ArtifactCorridorRow[];
}

export interface ParsedStaticArtifact {
  version: string;
  attribution: string;
  assets: Asset[];
  corridors: Corridor[];
}

const ASSET_TYPES = new Set<AssetType>([
  "avg_speed_zone",
  "spot_camera",
  "red_light_camera",
  "mobile_camera",
  "police",
  "hazard",
  "ev_charger",
  "fuel_station",
]);

const ASSET_SOURCES = new Set<AssetSource>([
  "nzta",
  "gazette",
  "nslr",
  "ev_roam",
  "crowd",
]);

export function parseAssetRow(row: ArtifactAssetRow): Asset {
  if (!ASSET_TYPES.has(row.type as AssetType)) {
    throw new Error(`Unknown asset type: ${row.type}`);
  }
  if (!ASSET_SOURCES.has(row.source as AssetSource)) {
    throw new Error(`Unknown asset source: ${row.source}`);
  }
  return {
    id: row.id,
    type: row.type as AssetType,
    position: [row.lng, row.lat],
    headingDeg: row.heading_deg,
    roadName: row.road_name,
    region: row.region,
    speedLimitKmh: row.speed_limit_kmh,
    attributes: row.attributes ?? {},
    source: row.source as AssetSource,
    confidence: row.confidence,
    isActive: row.is_active,
  };
}

export function parseCorridorRow(row: ArtifactCorridorRow): Corridor {
  return makeCorridor({
    id: row.id,
    nztaRef: row.nzta_ref,
    directionLabel: row.direction_label,
    entry: [row.entry_lng, row.entry_lat],
    exit: [row.exit_lng, row.exit_lat],
    segments: row.segments.map((s) => ({
      lengthM: s.length_m,
      speedLimitKmh: s.speed_limit_kmh,
    })),
    totalLengthM: row.total_length_m,
    weightedLimitKmh: row.weighted_limit_kmh,
    isEnforcing: row.is_enforcing,
  });
}

export function parseStaticArtifact(payload: StaticArtifactPayload): ParsedStaticArtifact {
  return {
    version: payload.version,
    attribution: payload.attribution,
    assets: payload.assets.map(parseAssetRow).filter((a) => a.isActive),
    corridors: payload.corridors
      .filter((c) => c.is_active !== false)
      .map(parseCorridorRow),
  };
}

/** Phase-1 map / alert types shown in the static layer (crowd types stay gated). */
export const PHASE1_MAP_TYPES: readonly AssetType[] = [
  "avg_speed_zone",
  "spot_camera",
  "red_light_camera",
  "ev_charger",
];
