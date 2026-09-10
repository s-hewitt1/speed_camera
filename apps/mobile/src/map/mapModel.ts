import {
  PHASE1_MAP_TYPES,
  type Asset,
  type AssetType,
} from "@speed-camera-nz/core";

export const FILTER_CHIPS: { type: AssetType; label: string; color: string }[] = [
  { type: "avg_speed_zone", label: "Avg speed", color: "#4ade80" },
  { type: "spot_camera", label: "Spot", color: "#f87171" },
  { type: "red_light_camera", label: "Red light", color: "#fb923c" },
  { type: "ev_charger", label: "EV", color: "#38bdf8" },
];

export const EV_CONNECTORS = ["CCS", "CHAdeMO", "Type2"] as const;
export type EvConnector = (typeof EV_CONNECTORS)[number];

/** NZ mainland bounding box used to project WGS84 onto the map canvas. */
export const NZ_BOUNDS = {
  minLng: 166.2,
  maxLng: 178.8,
  minLat: -47.4,
  maxLat: -34.3,
} as const;

export interface MapPoint {
  asset: Asset;
  xPct: number;
  yPct: number;
}

export function projectNz(lng: number, lat: number): { xPct: number; yPct: number } {
  const xPct =
    ((lng - NZ_BOUNDS.minLng) / (NZ_BOUNDS.maxLng - NZ_BOUNDS.minLng)) * 100;
  const yPct =
    ((NZ_BOUNDS.maxLat - lat) / (NZ_BOUNDS.maxLat - NZ_BOUNDS.minLat)) * 100;
  return {
    xPct: Math.min(98, Math.max(2, xPct)),
    yPct: Math.min(98, Math.max(2, yPct)),
  };
}

export function filterMapAssets(
  assets: readonly Asset[],
  enabledTypes: ReadonlySet<AssetType>,
  evConnectors: ReadonlySet<string>,
): Asset[] {
  return assets.filter((a) => {
    if (!a.isActive) return false;
    if (!PHASE1_MAP_TYPES.includes(a.type)) return false;
    if (!enabledTypes.has(a.type)) return false;
    if (a.type === "ev_charger" && evConnectors.size > 0) {
      const connectors = Array.isArray(a.attributes.connectors)
        ? (a.attributes.connectors as string[])
        : [];
      if (!connectors.some((c) => evConnectors.has(c))) return false;
    }
    return true;
  });
}

export function toMapPoints(assets: readonly Asset[]): MapPoint[] {
  return assets.map((asset) => ({
    asset,
    ...projectNz(asset.position[0], asset.position[1]),
  }));
}

export function chipColor(type: AssetType): string {
  return FILTER_CHIPS.find((c) => c.type === type)?.color ?? "#9aa6c8";
}

export function assetTypeLabel(type: AssetType): string {
  return FILTER_CHIPS.find((c) => c.type === type)?.label ?? type.replaceAll("_", " ");
}
