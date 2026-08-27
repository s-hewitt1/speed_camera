import type { ExpoConfig } from "expo/config";

// Product identity is a single find-and-replaceable constant (Plan A §0).
const DISPLAY_NAME = "Speed Camera NZ";
const SLUG = "speed-camera-nz";
const BUNDLE_ID = "nz.speedcamera.app";

const config: ExpoConfig = {
  name: DISPLAY_NAME,
  slug: SLUG,
  version: "0.1.0",
  orientation: "portrait",
  scheme: SLUG,
  userInterfaceStyle: "automatic",
  newArchEnabled: true,
  ios: {
    bundleIdentifier: BUNDLE_ID,
    supportsTablet: true,
    // Foreground-only in Phase 1 (Plan A §7). Purpose strings required by Apple.
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        "Speed Camera NZ uses your location to calculate your speed, average-speed-zone compliance, and to alert you to nearby cameras.",
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: BUNDLE_ID,
    permissions: ["ACCESS_FINE_LOCATION", "ACCESS_COARSE_LOCATION"],
  },
  plugins: [
    [
      "expo-location",
      {
        locationWhenInUsePermission:
          "Speed Camera NZ uses your location to coach average speed and alert to cameras.",
      },
    ],
  ],
  extra: {
    // Phase 1 ships static-only. No Supabase keys required to run.
    liveBackendEnabled: false,
  },
};

export default config;
