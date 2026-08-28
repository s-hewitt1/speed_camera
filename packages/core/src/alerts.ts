import type { Asset, AssetType, LngLat } from "./types.js";
import { bearingDeg, haversineM, headingDeltaDeg } from "./geo.js";
import { LIVE_BACKEND_ENABLED } from "./config.js";

export interface AlertConfig {
  /** Announce on approach within the alert distance. */
  approach: boolean;
  /** Only alert when the asset faces the direction of travel. */
  directionFiltered: boolean;
  /** Phase the asset type activates in. */
  phase: 1 | 2;
}

/** Declarative alert config keyed by asset type (Plan A §5). */
export const ALERT_CONFIG: Record<AssetType, AlertConfig> = {
  avg_speed_zone: { approach: true, directionFiltered: true, phase: 1 },
  spot_camera: { approach: true, directionFiltered: true, phase: 1 },
  red_light_camera: { approach: true, directionFiltered: true, phase: 1 },
  mobile_camera: { approach: true, directionFiltered: true, phase: 2 },
  police: { approach: true, directionFiltered: true, phase: 2 },
  hazard: { approach: true, directionFiltered: false, phase: 2 },
  ev_charger: { approach: false, directionFiltered: false, phase: 1 },
  fuel_station: { approach: false, directionFiltered: false, phase: 1 },
};

export interface DriverState {
  position: LngLat;
  /** Travel bearing in degrees; null if unknown (e.g. stationary). */
  bearingDeg: number | null;
  alertDistanceM: number;
  /** Enforce heading-based direction filtering when true. */
  directionFilter: boolean;
}

export interface PendingAlert {
  asset: Asset;
  distanceM: number;
  message: string;
}

const HEADING_TOLERANCE_DEG = 60;

function voiceMessage(asset: Asset): string {
  const limit = asset.speedLimitKmh ? `, limit ${asset.speedLimitKmh}` : "";
  switch (asset.type) {
    case "avg_speed_zone":
      return `Average speed zone ahead${limit}.`;
    case "spot_camera":
      return `Speed camera ahead${limit}.`;
    case "red_light_camera":
      return "Red light camera ahead.";
    case "mobile_camera":
      return "Reported mobile camera ahead.";
    case "police":
      return "Reported police ahead.";
    case "hazard":
      return "Hazard reported ahead.";
    default:
      return "Asset ahead.";
  }
}

/**
 * Return direction-filtered approach alerts for assets within the alert range,
 * nearest first. Phase-2 asset types are gated off until the live backend flag
 * is on (Plan A §5, §6).
 */
export function evaluateAlerts(
  assets: readonly Asset[],
  driver: DriverState,
): PendingAlert[] {
  const alerts: PendingAlert[] = [];
  for (const asset of assets) {
    if (!asset.isActive) continue;
    const cfg = ALERT_CONFIG[asset.type];
    if (!cfg.approach) continue;
    if (cfg.phase === 2 && !LIVE_BACKEND_ENABLED) continue;

    const distanceM = haversineM(driver.position, asset.position);
    if (distanceM > driver.alertDistanceM) continue;

    if (
      cfg.directionFiltered &&
      driver.directionFilter &&
      driver.bearingDeg !== null &&
      asset.headingDeg !== null
    ) {
      const delta = headingDeltaDeg(asset.headingDeg, driver.bearingDeg);
      if (delta > HEADING_TOLERANCE_DEG) continue;
    }

    alerts.push({ asset, distanceM, message: voiceMessage(asset) });
  }
  alerts.sort((a, b) => a.distanceM - b.distanceM);
  return alerts;
}

export { bearingDeg };
