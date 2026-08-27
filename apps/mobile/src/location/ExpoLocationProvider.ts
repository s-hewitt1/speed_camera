import * as Location from "expo-location";

import type { LocationFix, LocationListener, LocationProvider } from "./LocationProvider";

/** expo-location backed provider (foreground-only in Phase 1). */
export class ExpoLocationProvider implements LocationProvider {
  private subscription: Location.LocationSubscription | null = null;

  async start(listener: LocationListener): Promise<void> {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      throw new Error("Location permission not granted");
    }
    this.subscription = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.BestForNavigation,
        timeInterval: 1000,
        distanceInterval: 1,
      },
      (pos) => {
        const fix: LocationFix = {
          lng: pos.coords.longitude,
          lat: pos.coords.latitude,
          speedMps: pos.coords.speed ?? 0,
          headingDeg: pos.coords.heading ?? null,
          horizontalAccuracyM: pos.coords.accuracy ?? 999,
          monotonicSec: pos.timestamp / 1000,
        };
        listener(fix);
      },
    );
  }

  stop(): void {
    this.subscription?.remove();
    this.subscription = null;
  }
}
